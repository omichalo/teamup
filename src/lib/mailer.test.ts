import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { sendMail } from "@/lib/mailer";

describe("sendMail sink", () => {
  const originalMode = process.env.TEAMUP_MAIL_MODE;
  const originalSink = process.env.TEAMUP_MAIL_SINK_DIR;
  const originalCloud = process.env.TEAMUP_CLOUD_AGENT;
  const originalHosted = process.env.FIREBASE_WEBAPP_CONFIG;
  let sinkDir: string;

  beforeEach(() => {
    sinkDir = fs.mkdtempSync(path.join(os.tmpdir(), "teamup-mail-sink-"));
    process.env.TEAMUP_MAIL_SINK_DIR = sinkDir;
    process.env.TEAMUP_MAIL_MODE = "sink";
    delete process.env.TEAMUP_CLOUD_AGENT;
    delete process.env.FIREBASE_WEBAPP_CONFIG;
  });

  afterEach(() => {
    if (originalMode === undefined) {
      delete process.env.TEAMUP_MAIL_MODE;
    } else {
      process.env.TEAMUP_MAIL_MODE = originalMode;
    }
    if (originalSink === undefined) {
      delete process.env.TEAMUP_MAIL_SINK_DIR;
    } else {
      process.env.TEAMUP_MAIL_SINK_DIR = originalSink;
    }
    if (originalCloud === undefined) {
      delete process.env.TEAMUP_CLOUD_AGENT;
    } else {
      process.env.TEAMUP_CLOUD_AGENT = originalCloud;
    }
    if (originalHosted === undefined) {
      delete process.env.FIREBASE_WEBAPP_CONFIG;
    } else {
      process.env.FIREBASE_WEBAPP_CONFIG = originalHosted;
    }
    fs.rmSync(sinkDir, { recursive: true, force: true });
  });

  it("capture le mail sans SMTP ni corps dans le journal fichier", async () => {
    await sendMail({
      to: "player@emulator.teamup.test",
      subject: "Test sink",
      html: "<p>secret-reset-token</p>",
      text: "secret-reset-token",
    });

    const raw = fs.readFileSync(path.join(sinkDir, "outbox.jsonl"), "utf8");
    expect(raw).toContain("player@emulator.teamup.test");
    expect(raw).toContain("Test sink");
    expect(raw).not.toContain("secret-reset-token");
  });
});
