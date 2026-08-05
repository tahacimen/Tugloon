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

let source = (await readFile(consentExecutor, "utf8")).replace(/\r\n/g, "\n");

for (const [from, to] of replacements) {
  source = source.replaceAll(from, to);
}

source = source.replace(
  "parameters.tagForUnderAgeOfConsent = tagForUnderAgeOfConsent",
  "parameters.isTaggedForUnderAgeOfConsent = tagForUnderAgeOfConsent",
);

const callbackBasedConsentForm = `    func showConsentForm(_ call: CAPPluginCall) {
        if let rootViewController = plugin?.getRootVC() {
            let formStatus = ConsentInformation.shared.formStatus

            if formStatus == FormStatus.available {
                ConsentForm.load(completionHandler: {form, loadError in
                    if loadError != nil {
                        call.reject(loadError?.localizedDescription ?? "Load consent form error")
                        return
                    }

                    if ConsentInformation.shared.consentStatus == ConsentStatus.required {
                        form?.present(from: rootViewController, completionHandler: { dismissError in
                            if dismissError != nil {
                                call.reject(dismissError?.localizedDescription ?? "Consent dismiss error")
                                return
                            }

                            call.resolve([
                                "status": self.getConsentStatusString(ConsentInformation.shared.consentStatus)
                            ])
                        })
                    } else {
                        call.resolve([
                            "status": self.getConsentStatusString(ConsentInformation.shared.consentStatus)
                        ])
                    }
                })
            } else {
                call.reject("Consent Form not available")
            }
        } else {
            call.reject("No ViewController")
        }
    }`;

const asyncConsentForm = `    func showConsentForm(_ call: CAPPluginCall) {
        guard let rootViewController = plugin?.getRootVC() else {
            call.reject("No ViewController")
            return
        }

        guard ConsentInformation.shared.formStatus == FormStatus.available else {
            call.reject("Consent Form not available")
            return
        }

        Task { @MainActor in
            do {
                let form = try await ConsentForm.load()
                if ConsentInformation.shared.consentStatus == ConsentStatus.required {
                    try await form.present(from: rootViewController)
                }

                call.resolve([
                    "status": self.getConsentStatusString(ConsentInformation.shared.consentStatus)
                ])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }`;

if (source.includes(callbackBasedConsentForm)) {
  source = source.replace(callbackBasedConsentForm, asyncConsentForm);
}

if (
  source.includes("UMPConsent") ||
  source.includes("parameters.tagForUnderAgeOfConsent =") ||
  source.includes("ConsentForm.load(completionHandler:")
) {
  throw new Error("AdMob iOS consent compatibility patch could not be applied completely.");
}

await writeFile(consentExecutor, source);
console.log("Applied AdMob iOS consent compatibility patch.");
