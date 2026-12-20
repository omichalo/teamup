#!/usr/bin/env node
/**
 * Inventaire d'une release TeamUp : commits et PR entre origin/main et origin/staging,
 * version courante, suggestion SemVer.
 *
 * Usage :
 *   node scripts/release-inventory.mjs
 *   node scripts/release-inventory.mjs --json
 */

import { execFileSync } from "child_process";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAIN_REF = "origin/main";
const STAGING_REF = "origin/staging";

function run(command, args) {
  return execFileSync(command, args, {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function tryRun(command, args) {
  try {
    return run(command, args);
  } catch {
    return "";
  }
}

function readPackageVersion() {
  const raw = readFileSync(join(REPO_ROOT, "package.json"), "utf8");
  const parsed = JSON.parse(raw);
  if (typeof parsed.version !== "string" || !parsed.version.trim()) {
    throw new Error("package.json: version manquante");
  }
  return parsed.version.trim();
}

function parseSemver(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    throw new Error(`Version non SemVer: ${version}`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function bump(version, kind) {
  const current = parseSemver(version);
  if (kind === "major") {
    return `${current.major + 1}.0.0`;
  }
  if (kind === "minor") {
    return `${current.major}.${current.minor + 1}.0`;
  }
  return `${current.major}.${current.minor}.${current.patch + 1}`;
}

function listCommits() {
  const raw = tryRun("git", [
    "log",
    "--pretty=format:%h%x09%s",
    `${MAIN_REF}..${STAGING_REF}`,
  ]);
  if (!raw) return [];
  return raw.split("\n").map((line) => {
    const tab = line.indexOf("\t");
    return {
      sha: tab === -1 ? line : line.slice(0, tab),
      subject: tab === -1 ? "" : line.slice(tab + 1),
    };
  });
}

function listMergedStagingPrs(sinceIso) {
  const raw = tryRun("gh", [
    "pr",
    "list",
    "--base",
    "staging",
    "--state",
    "merged",
    "--limit",
    "50",
    "--json",
    "number,title,mergedAt,url,headRefName",
  ]);
  if (!raw) return [];
  const prs = JSON.parse(raw);
  if (!Array.isArray(prs)) return [];
  return prs.filter((pr) => {
    if (!sinceIso || typeof pr.mergedAt !== "string") return true;
    return pr.mergedAt >= sinceIso;
  });
}

function lastMainReleaseIso() {
  return tryRun("git", ["log", "-1", "--format=%cI", MAIN_REF]);
}

function classifyBump(commits) {
  const subjects = commits.map((commit) => commit.subject.toLowerCase());
  const hasFeature = subjects.some(
    (subject) =>
      subject.startsWith("feat") ||
      subject.includes("!:") ||
      subject.startsWith("release:")
  );
  return hasFeature ? "minor" : "patch";
}

function main() {
  const asJson = process.argv.includes("--json");
  tryRun("git", ["fetch", "origin", "main", "staging"]);

  const currentVersion = readPackageVersion();
  const commits = listCommits();
  const suggestedKind = classifyBump(commits);
  const suggestedVersion = bump(currentVersion, suggestedKind);
  const sinceIso = lastMainReleaseIso();
  const pullRequests = commits.length === 0 ? [] : listMergedStagingPrs(sinceIso);
  const ghAvailable = tryRun("gh", ["--version"]) !== "";
  const payload = {
    currentVersion,
    suggestedKind,
    suggestedVersion,
    main: MAIN_REF,
    staging: STAGING_REF,
    commitCount: commits.length,
    commits,
    pullRequests,
  };

  if (asJson) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }

  const lines = [
    `# Inventaire release TeamUp`,
    ``,
    `- Version actuelle : ${currentVersion}`,
    `- Suggestion : ${suggestedVersion} (${suggestedKind})`,
    `- Commits ${MAIN_REF}..${STAGING_REF} : ${commits.length}`,
    ``,
    `## Pull requests mergées sur staging depuis la dernière release main`,
  ];

  if (commits.length === 0) {
    lines.push(``, `_Rien à releaser : staging n'est pas en avance sur main._`);
  } else if (!ghAvailable) {
    lines.push(``, `_gh indisponible : lister les PR à la main._`);
  } else if (pullRequests.length === 0) {
    lines.push(``, `_Aucune PR staging mergée depuis la dernière release main._`);
  } else {
    lines.push(``);
    for (const pr of pullRequests) {
      lines.push(`- #${pr.number} ${pr.title} (${pr.url})`);
    }
  }

  lines.push(``, `## Commits`);
  if (commits.length === 0) {
    lines.push(``, `_staging n'a aucun commit en avance sur main._`);
  } else {
    lines.push(``);
    for (const commit of commits) {
      lines.push(`- ${commit.sha} ${commit.subject}`);
    }
  }

  process.stdout.write(`${lines.join("\n")}\n`);
}

main();
