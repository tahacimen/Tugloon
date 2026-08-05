import { readFile, writeFile } from "node:fs/promises";

const consentExecutor = new URL(
  "../node_modules/@capacitor-community/admob/ios/Sources/AdMobPlugin/Consent/ConsentExecutor.swift",
  import.meta.url,
);

const replacements = [
  ["UMPConsentInformation.sharedInstance", "ConsentInformation.shared"],
  ["UMPConsentInformation", "ConsentInformation"],
  ["UMPConsentStatus", "ConsentStatus"],
  ["UMPFormStatus", "FormStatus"],
  ["UMPConsentForm", "ConsentForm"],
  ["UMPRequestParameters", "RequestParameters"],
  ["UMPDebugSettings", "DebugSettings"],
  ["UMPDebugGeography", "DebugGeography"],
];

let source = await readFile(consentExecutor, "utf8");

for (const [from, to] of replacements) {
  source = source.replaceAll(from, to);
}

if (source.includes("UMPConsent")) {
  throw new Error("AdMob iOS consent compatibility patch could not be applied completely.");
}

await writeFile(consentExecutor, source);
console.log("Applied AdMob iOS consent compatibility patch.");
