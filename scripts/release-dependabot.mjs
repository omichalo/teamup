#!/usr/bin/env node
/**
 * Passe Dependabot d'une release TeamUp : alertes + PR ouvertes vers main,
 * versions installées sur main/staging, proposition intégrer / reporter / ignorer.
 *
 * Aucun merge. Les bumps retenus passent ensuite par une PR vers staging.
 *
 * Usage :
 *   node scripts/release-dependabot.mjs
 *   node scripts/release-dependabot.mjs --json
 */

import { execFileSync } from "child_process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAIN_REF = "origin/main";
const STAGING_REF = "origin/staging";

const BLAST_RADIUS = new Set([
  "next",
  "react",
  "react-dom",
  "firebase",
  "firebase-admin",
  "firebase-functions",
  "stripe",
  "@stripe/stripe-js",
]);

const SEVERITY_RANK = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function run(command, args) {
  return execFileSync(command, args, {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 20 * 1024 * 1024,
  }).trim();
}

function tryRun(command, args) {
  try {
    return run(command, args);
  } catch {
    return "";
  }
}

function parseJson(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function ghAvailable() {
  return tryRun("gh", ["--version"]) !== "";
}

function repoNameWithOwner() {
  return tryRun("gh", ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
}

function parseVersion(value) {
  if (typeof value !== "string") return null;
  const match = value
    .trim()
    .replace(/^v/, "")
    .match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2] ?? 0);
  const patch = Number(match[3] ?? 0);
  return {
    major,
    minor,
    patch,
    raw: `${major}.${minor}.${patch}`,
  };
}

function compareVersions(left, right) {
  if (left.major !== right.major) return left.major - right.major;
  if (left.minor !== right.minor) return left.minor - right.minor;
  return left.patch - right.patch;
}

function bumpKind(fromVersion, toVersion) {
  const from = parseVersion(fromVersion);
  const to = parseVersion(toVersion);
  if (!from || !to) return "unknown";
  if (to.major !== from.major) return "major";
  if (to.minor !== from.minor) return "minor";
  if (to.patch !== from.patch) return "patch";
  return "none";
}

function maxSeverity(values) {
  let best = "low";
  for (const value of values) {
    if ((SEVERITY_RANK[value] ?? 0) > (SEVERITY_RANK[best] ?? 0)) {
      best = value;
    }
  }
  return best;
}

function readLockfile(ref, lockPath) {
  const raw = tryRun("git", ["show", `${ref}:${lockPath}`]);
  return parseJson(raw, null);
}

function installedCopies(lock, packageName) {
  if (!lock || typeof lock !== "object" || !lock.packages) return [];
  const suffix = `node_modules/${packageName}`;
  const copies = [];
  for (const [pkgPath, meta] of Object.entries(lock.packages)) {
    if (pkgPath !== suffix && !pkgPath.endsWith(`/${suffix}`)) continue;
    if (!meta || typeof meta.version !== "string") continue;
    copies.push({
      path: pkgPath,
      version: meta.version,
      nested: pkgPath !== suffix,
    });
  }
  return copies.sort((a, b) => a.path.localeCompare(b.path));
}

function uniqueVersions(copies) {
  return [...new Set(copies.map((copy) => copy.version))];
}

function compareWithOperator(current, operator, target) {
  const delta = compareVersions(current, target);
  if (operator === "<") return delta < 0;
  if (operator === "<=") return delta <= 0;
  if (operator === ">") return delta > 0;
  if (operator === ">=") return delta >= 0;
  return delta === 0;
}

function versionInRange(version, range) {
  const current = parseVersion(version);
  if (!current) return true;
  if (typeof range !== "string" || !range.trim()) return false;
  return range.split(",").every((part) => {
    const match = /^(<=|>=|<|>|=)?\s*v?(\d+(?:\.\d+){0,2})\s*$/.exec(part.trim());
    if (!match) return false;
    const target = parseVersion(match[2]);
    if (!target) return false;
    return compareWithOperator(current, match[1] ?? "=", target);
  });
}

function copyIsVulnerable(copy, alerts) {
  return alerts.some((alert) => {
    if (alert.vulnerableRange) {
      return versionInRange(copy.version, alert.vulnerableRange);
    }
    const current = parseVersion(copy.version);
    const patched = parseVersion(alert.firstPatched);
    if (!current || !patched) return true;
    return compareVersions(current, patched) < 0;
  });
}

function vulnerableCopies(copies, alerts) {
  return copies.filter((copy) => copyIsVulnerable(copy, alerts));
}

function patchedVersions(alertItems) {
  return [
    ...new Set(
      alertItems
        .map((item) => parseVersion(item.firstPatched)?.raw)
        .filter(Boolean)
    ),
  ].sort((left, right) =>
    compareVersions(parseVersion(left), parseVersion(right))
  );
}

function highestSameMajorPatch(vulnerable, patched) {
  const majors = new Set(
    vulnerable
      .map((copy) => parseVersion(copy.version)?.major)
      .filter((major) => typeof major === "number")
  );
  const candidates = patched
    .map((version) => parseVersion(version))
    .filter((version) => version && majors.has(version.major))
    .sort(compareVersions);
  return candidates.at(-1)?.raw ?? null;
}

function lowestVersion(copies) {
  const parsed = copies
    .map((copy) => parseVersion(copy.version))
    .filter(Boolean)
    .sort(compareVersions);
  return parsed[0]?.raw ?? null;
}

function fetchPaginated(endpoint) {
  const raw = tryRun("gh", ["api", "--paginate", "--slurp", endpoint]);
  const pages = parseJson(raw, []);
  if (!Array.isArray(pages)) return [];
  return pages.flatMap((page) => (Array.isArray(page) ? page : []));
}

function listOpenAlerts(repo) {
  if (!repo) return [];
  return fetchPaginated(
    `repos/${repo}/dependabot/alerts?state=open&per_page=100`
  );
}

function listOpenDependabotPrs() {
  const raw = tryRun("gh", [
    "pr",
    "list",
    "--author",
    "app/dependabot",
    "--state",
    "open",
    "--limit",
    "100",
    "--json",
    "number,title,url,baseRefName,mergeable,statusCheckRollup",
  ]);
  const prs = parseJson(raw, []);
  return Array.isArray(prs) ? prs : [];
}

function parseDependabotTitle(title) {
  const match =
    /^chore\(deps(?:-dev)?\): bump (.+?)(?: from (\S+) to (\S+))?(?: in (\/\S+))?$/i.exec(
      title.trim()
    );
  if (!match) {
    return { packageName: null, from: null, to: null, directory: "/" };
  }
  return {
    packageName: match[1],
    from: match[2] ?? null,
    to: match[3] ?? null,
    directory: match[4] ?? "/",
  };
}

function checksConclusion(rollup) {
  if (!Array.isArray(rollup) || rollup.length === 0) return "unknown";
  const conclusions = rollup.map(
    (check) => check.conclusion || check.state || check.status || ""
  );
  if (conclusions.some((value) => /fail|error|cancel/i.test(String(value)))) {
    return "failure";
  }
  if (conclusions.every((value) => /success|skipped|neutral/i.test(String(value)))) {
    return "success";
  }
  return "pending";
}

function lockPathForManifest(manifestPath) {
  if (typeof manifestPath === "string" && manifestPath.startsWith("functions/")) {
    return "functions/package-lock.json";
  }
  return "package-lock.json";
}

function groupAlerts(alerts) {
  const groups = new Map();
  for (const alert of alerts) {
    const packageName = alert?.dependency?.package?.name;
    if (typeof packageName !== "string") continue;
    const manifest = alert?.dependency?.manifest_path ?? "package-lock.json";
    const key = `${manifest}::${packageName}`;
    const current = groups.get(key) ?? {
      packageName,
      manifest,
      lockPath: lockPathForManifest(manifest),
      scope: alert?.dependency?.scope ?? "unknown",
      alerts: [],
    };
    current.alerts.push({
      number: alert.number,
      severity: alert?.security_advisory?.severity ?? "low",
      summary: alert?.security_advisory?.summary ?? "",
      ghsa: alert?.security_advisory?.ghsa_id ?? "",
      url: alert?.html_url ?? "",
      vulnerableRange:
        alert?.security_vulnerability?.vulnerable_version_range ?? "",
      firstPatched:
        alert?.security_vulnerability?.first_patched_version?.identifier ?? null,
    });
    groups.set(key, current);
  }
  return [...groups.values()];
}

function highestPatched(alertItems) {
  return patchedVersions(alertItems).at(-1) ?? null;
}

function matchPrs(prs, packageName, lockPath) {
  return prs.filter((pr) => {
    const parsed = parseDependabotTitle(pr.title ?? "");
    if (parsed.packageName !== packageName) return false;
    if (lockPath.startsWith("functions/")) {
      return parsed.directory === "/functions";
    }
    return parsed.directory === "/";
  });
}

function proposePackage(entry) {
  const reasons = [];
  const stagingVulnerable = vulnerableCopies(
    entry.installedStaging,
    entry.alerts
  );
  const mainVulnerable = vulnerableCopies(entry.installedMain, entry.alerts);
  const nestedOnly =
    stagingVulnerable.length > 0 && stagingVulnerable.every((copy) => copy.nested);
  const current =
    lowestVersion(stagingVulnerable) ?? lowestVersion(mainVulnerable);
  const sameMajorTarget = highestSameMajorPatch(
    stagingVulnerable.length > 0 ? stagingVulnerable : mainVulnerable,
    entry.patchedVersions
  );
  const kind = bumpKind(current, sameMajorTarget ?? entry.firstPatched);
  const ciFailed = entry.pullRequests.some((pr) => pr.checks === "failure");
  const residualMajor =
    Boolean(entry.firstPatched) &&
    Boolean(sameMajorTarget) &&
    parseVersion(entry.firstPatched) &&
    parseVersion(sameMajorTarget) &&
    parseVersion(entry.firstPatched).major > parseVersion(sameMajorTarget).major;

  if (stagingVulnerable.length === 0 && mainVulnerable.length === 0) {
    reasons.push("déjà corrigé sur staging et main");
    return { proposal: "ignore", reasons, recommendedVersion: null };
  }
  if (stagingVulnerable.length === 0 && mainVulnerable.length > 0) {
    reasons.push("staging a déjà le correctif ; la release l'emportera");
    return { proposal: "ignore", reasons, recommendedVersion: null };
  }
  if (ciFailed) {
    reasons.push("CI Dependabot en échec");
    return { proposal: "defer", reasons, recommendedVersion: sameMajorTarget };
  }
  if (nestedOnly) {
    reasons.push("uniquement des copies imbriquées ; vérifier le paquet parent");
    if (!sameMajorTarget) {
      reasons.push(
        `correctif hors majeure actuelle (${current} → ${entry.firstPatched ?? "inconnu"})`
      );
    }
    return {
      proposal: "review",
      reasons,
      recommendedVersion: sameMajorTarget ?? entry.firstPatched,
    };
  }
  if (BLAST_RADIUS.has(entry.packageName) || (!sameMajorTarget && kind === "major")) {
    if (!sameMajorTarget) {
      reasons.push(
        `correctif majeur (${current} → ${entry.firstPatched ?? "inconnu"})`
      );
    }
    if (BLAST_RADIUS.has(entry.packageName)) {
      reasons.push("paquet à fort impact (runtime / paiement / Firebase)");
    }
    reasons.push("recette dédiée avant intégration");
    return {
      proposal: "defer",
      reasons,
      recommendedVersion: sameMajorTarget ?? entry.firstPatched,
    };
  }
  if (sameMajorTarget && (kind === "patch" || kind === "minor")) {
    reasons.push(`alerte ${entry.maxSeverity}, bump ${kind} vers ${sameMajorTarget}`);
    if (residualMajor) {
      reasons.push(
        `des alertes resteront jusqu'à ${entry.firstPatched} (majeure suivante)`
      );
    }
    return {
      proposal: "integrate",
      reasons,
      recommendedVersion: sameMajorTarget,
    };
  }
  reasons.push("à relire : gravité, SemVer ou périmètre peu clairs");
  return {
    proposal: "review",
    reasons,
    recommendedVersion: sameMajorTarget ?? entry.firstPatched,
  };
}

function buildInventory() {
  tryRun("git", ["fetch", "origin", "main", "staging"]);
  const ghOk = ghAvailable();
  const repo = ghOk ? repoNameWithOwner() : "";
  const alerts = ghOk ? listOpenAlerts(repo) : [];
  const pullRequests = ghOk ? listOpenDependabotPrs() : [];
  const locks = {
    mainRoot: readLockfile(MAIN_REF, "package-lock.json"),
    stagingRoot: readLockfile(STAGING_REF, "package-lock.json"),
    mainFunctions: readLockfile(MAIN_REF, "functions/package-lock.json"),
    stagingFunctions: readLockfile(STAGING_REF, "functions/package-lock.json"),
  };

  const grouped = groupAlerts(alerts);
  const packages = grouped.map((group) => {
    const mainLock = group.lockPath.startsWith("functions/")
      ? locks.mainFunctions
      : locks.mainRoot;
    const stagingLock = group.lockPath.startsWith("functions/")
      ? locks.stagingFunctions
      : locks.stagingRoot;
    const installedMain = installedCopies(mainLock, group.packageName);
    const installedStaging = installedCopies(stagingLock, group.packageName);
    const matchedPrs = matchPrs(pullRequests, group.packageName, group.lockPath).map(
      (pr) => ({
        number: pr.number,
        title: pr.title,
        url: pr.url,
        baseRefName: pr.baseRefName,
        mergeable: pr.mergeable,
        checks: checksConclusion(pr.statusCheckRollup),
      })
    );
    const entry = {
      packageName: group.packageName,
      manifest: group.manifest,
      lockPath: group.lockPath,
      scope: group.scope,
      maxSeverity: maxSeverity(group.alerts.map((item) => item.severity)),
      alertCount: group.alerts.length,
      firstPatched: highestPatched(group.alerts),
      patchedVersions: patchedVersions(group.alerts),
      installedMain,
      installedStaging,
      vulnerableMain: vulnerableCopies(installedMain, group.alerts),
      vulnerableStaging: vulnerableCopies(installedStaging, group.alerts),
      versionsMain: uniqueVersions(installedMain),
      versionsStaging: uniqueVersions(installedStaging),
      pullRequests: matchedPrs,
      alerts: group.alerts,
    };
    return { ...entry, ...proposePackage(entry) };
  });

  const unmatchedPrs = pullRequests
    .filter((pr) => {
      const parsed = parseDependabotTitle(pr.title ?? "");
      return !packages.some(
        (entry) =>
          entry.packageName === parsed.packageName &&
          ((entry.lockPath.startsWith("functions/") &&
            parsed.directory === "/functions") ||
            (!entry.lockPath.startsWith("functions/") && parsed.directory === "/"))
      );
    })
    .map((pr) => {
      const parsed = parseDependabotTitle(pr.title ?? "");
      const kind = bumpKind(parsed.from, parsed.to);
      const reasons = [];
      let proposal = "review";
      if (kind === "major" || BLAST_RADIUS.has(parsed.packageName ?? "")) {
        proposal = "defer";
        reasons.push("montée de version à fort impact ou majeure");
      } else if (checksConclusion(pr.statusCheckRollup) === "failure") {
        proposal = "defer";
        reasons.push("CI Dependabot en échec");
      } else {
        reasons.push("PR Dependabot sans alerte ouverte associée");
      }
      return {
        number: pr.number,
        title: pr.title,
        url: pr.url,
        packageName: parsed.packageName,
        from: parsed.from,
        to: parsed.to,
        directory: parsed.directory,
        checks: checksConclusion(pr.statusCheckRollup),
        proposal,
        reasons,
      };
    });

  const summary = {
    integrate: packages.filter((item) => item.proposal === "integrate").length,
    defer: packages.filter((item) => item.proposal === "defer").length,
    ignore: packages.filter((item) => item.proposal === "ignore").length,
    review: packages.filter((item) => item.proposal === "review").length,
    unmatchedPrs: unmatchedPrs.length,
  };

  return {
    main: MAIN_REF,
    staging: STAGING_REF,
    ghAvailable: ghOk,
    alertCount: alerts.length,
    pullRequestCount: pullRequests.length,
    summary,
    packages,
    unmatchedPullRequests: unmatchedPrs,
  };
}

function formatCopies(copies) {
  if (copies.length === 0) return "aucune copie vulnérable";
  return copies
    .map((copy) => `${copy.version}${copy.nested ? ` (${copy.path})` : ""}`)
    .join(", ");
}

function renderMarkdown(payload) {
  const lines = [
    `# Passe Dependabot release TeamUp`,
    ``,
    `- Alertes ouvertes : ${payload.alertCount}`,
    `- PR Dependabot ouvertes : ${payload.pullRequestCount}`,
    `- Proposition : ${payload.summary.integrate} à intégrer, ${payload.summary.defer} à reporter, ${payload.summary.review} à relire, ${payload.summary.ignore} à ignorer`,
    ``,
    `_Aucun merge automatique. Les bumps retenus passent par une PR vers staging._`,
  ];

  if (!payload.ghAvailable) {
    lines.push(``, `_gh indisponible : impossible de lire les alertes et PR Dependabot._`);
    return `${lines.join("\n")}\n`;
  }

  const order = ["integrate", "defer", "review", "ignore"];
  const labels = {
    integrate: "À intégrer dans cette release",
    defer: "À reporter",
    review: "À relire",
    ignore: "À ignorer",
  };

  for (const proposal of order) {
    const items = payload.packages.filter((item) => item.proposal === proposal);
    lines.push(``, `## ${labels[proposal]}`);
    if (items.length === 0) {
      lines.push(``, `_Aucun paquet._`);
      continue;
    }
    lines.push(``);
    for (const item of items) {
      lines.push(
        `### ${item.packageName} (${item.lockPath})`,
        `- Gravité max : ${item.maxSeverity} · ${item.alertCount} alerte(s)`,
        `- Correctifs publiés : ${item.patchedVersions.join(", ") || "inconnu"}`,
        `- Version recommandée : ${item.recommendedVersion ?? "aucune"}`,
        `- Copies vulnérables main : ${formatCopies(item.vulnerableMain)}`,
        `- Copies vulnérables staging : ${formatCopies(item.vulnerableStaging)}`,
        `- Motif : ${item.reasons.join(" ; ")}`
      );
      if (item.pullRequests.length > 0) {
        for (const pr of item.pullRequests) {
          lines.push(`- PR #${pr.number} ${pr.title} (${pr.url}) · CI ${pr.checks}`);
        }
      }
    }
  }

  lines.push(``, `## PR Dependabot sans alerte groupée`);
  if (payload.unmatchedPullRequests.length === 0) {
    lines.push(``, `_Aucune._`);
  } else {
    lines.push(``);
    for (const pr of payload.unmatchedPullRequests) {
      lines.push(
        `- #${pr.number} ${pr.title} → ${pr.proposal} (${pr.reasons.join(" ; ")})`
      );
    }
  }

  return `${lines.join("\n")}\n`;
}

function main() {
  const payload = buildInventory();
  if (process.argv.includes("--json")) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }
  process.stdout.write(renderMarkdown(payload));
}

main();
