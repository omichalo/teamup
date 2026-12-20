import packageJson from "../../package.json";

/** Version SemVer exposée par `/api/health` et les notes de release. */
export const APP_VERSION: string = packageJson.version;
