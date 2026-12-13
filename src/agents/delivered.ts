import { computeChecksum } from "../extensions/anchor.js";

/**
 * SHA-256 of every earlier delivered version of `resources/agents/<agent>/<file>`, newest first: a project's
 * copy equal to one of them was never edited. Changing a delivered text means adding the replaced version here;
 * `tests/agents-seed-refresh.test.ts` compares this list with the git history.
 */
const EARLIER: Record<string, readonly string[]> = {
  "antagonist/behavior.md": ["bc592115cdf5d15171bda3b5fd4f38a960030423ceb3568d87e9f0ca14f7547a", "5b4d2915f98a5db67776a681bcf75f94bdf2a94ea324318af4f91fc9723dacd1"],
  "executor/behavior.md": [
    "87c9cbb13e0eb22c6e5408aefdfed95c77a20248e6ca8f73239bc801311a49ab",
    "e98f1683391dc65b497d67caefed58d112c78986cbcda0e1ed589d45c8706a96",
  ],
  "maestro/behavior.md": [
    "82dc866c89ebed776fc5ff92d7efc065c9803740e311ae4df2df4c5a1484312b",
    "4acc841158f2862f292cc3974c8358c013bb69e8c01fa209af183319400988af",
    "d3bdb1756dd6ff69f7dc142a425be20e9a0804604466c4387339c8726983dd70",
    "b7d426cb9e523e1544c063257734149d1280feeaaf9215a2279bf494a4166175",
    "5169198d3c648949c2784f6103d86df288f3caa34d0ac7d6fdf3f88d082d7697",
    "4bb295fab1c9da780a905e4ea4f2467e643b8f7b8ff085456c6c166efc5089b2",
    "4016747d8c8aca89f1f31c7e4e7d4899d20230e898172c35dd62dce4b7c122ab",
    "bc124e481fcdcec99647b7ffaed351f87e9479cb120bdb45f4e068634e76af68",
    "798f5194f7a7e448255cde6be61a90c8cf551a7baa2dad20931a1e5551854951",
    "34c3d128ada7c9f6a35c2d25f51d47cdfd02fde45c8abe56617f642e83afa0dc",
  ],
  "maestro/description.md": [
    "6e47f9c23b56cad9a096d31e16bd4301de01dd31392de27a34f1cbe5d86641bf",
    "eef9d7bc1c928f82adab2c430db74a3529c0df389750331587ff5aae1f956c07",
  ],
};

/** Whether the text is an earlier delivered version of `<agent>/<file>`. */
export function isDelivered(agentFile: string, text: string): boolean {
  return EARLIER[agentFile]?.includes(computeChecksum(text)) ?? false;
}
