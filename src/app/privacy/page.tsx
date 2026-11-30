import type { Metadata } from "next";
import { AppLink as Link } from "@/components/layout/app-link";
import { Cloud, LockKeyhole, ShieldCheck } from "lucide-react";
import { setupStatus } from "@/lib/firebase/config";
import { RepairDataControls } from "@/components/repair/data-controls";
export const metadata: Metadata = { title: "Settings & privacy" };
export default function PrivacyPage() {
  const status = setupStatus();
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">A BOUNDARY YOU CAN UNDERSTAND</p>
          <h1>Settings & privacy.</h1>
          <p className="page-intro">
            What stays here. What can leave. What you control.
          </p>
        </div>
        <ShieldCheck size={30} />
      </div>
      <section className="privacy-lead">
        <LockKeyhole size={34} />
        <div>
          <h2>Private by design, explicit by choice.</h2>
          <p>
            Editable repair notes and photographs can only enter a local
            inference request. Cloud-eligible tests use fixed, allowlisted
            fields and require approval of the exact generation request for
            every attempt.
          </p>
        </div>
      </section>
      <div className="privacy-columns">
        <section className="panel">
          <LockKeyhole size={23} />
          <h2>Stays on your device</h2>
          <ul>
            <li>
              Repair passports, original photographs and capture drafts are
              saved in this browser’s IndexedDB. Reloading restores saved work.
              Lab test inputs remain memory-only.
            </li>
            <li>
              Local inference uses Firebase’s ONLY_ON_DEVICE policy. It never
              falls back to cloud.
            </li>
            <li>
              Lab telemetry stores only the policy and up to 30 sanitized
              traces, never prompts or photographs. Saved repair passports can
              contain private notes and user-approved AI drafts.
            </li>
            <li>
              Export important passports as JSON or readable text. This
              browser’s records are not synced or encrypted by FieldFold;
              clearing site data removes them.
            </li>
          </ul>
        </section>
        <section className="panel">
          <Cloud size={23} />
          <h2>Eligible with your approval</h2>
          <ul>
            <li>
              Device category, symptom and external observation selected from
              fixed choices.
            </li>
            <li>
              The lab shows these fields and fixed instructions. Historical
              evidence comparison additionally includes selected bundled public
              records, with their source and license. Each flow previews the
              exact generation request before approval.
            </li>
            <li>
              Firebase adds model configuration, SDK metadata and authentication
              headers. Google receives network metadata such as IP address.
            </li>
            <li>
              App Check uses Google attestation on cloud-eligible actions. Its
              debug token and Chrome model files are managed separately from
              FieldFold data.
            </li>
          </ul>
        </section>
      </div>
      <section className="panel setup-guide">
        <section>
          <h2>Connection setup</h2>
          <div className="setup-state">
            <span className="pill">
              Firebase: {status.firebase ? "config present" : "missing"}
            </span>
            <span className="pill">
              App Check: {status.appCheck ? "config present" : "missing"}
            </span>
            <span className="pill">Model: {status.model ?? "missing"}</span>
          </div>
          <p>
            Configuration presence does not prove connectivity, attestation or
            successful inference. Enter values in <code>.env.local</code> on
            your machine; never paste credentials into chat.
          </p>
          <ol>
            <li>
              Create a Firebase project on the no-cost Spark plan and register a
              web app. Analytics is unnecessary.
            </li>
            <li>
              In Firebase Console → AI Logic, complete Get started and choose
              the Gemini Developer API. Keep the generated Gemini server API key
              out of the client.
            </li>
            <li>
              Copy <code>.env.example</code> to <code>.env.local</code>. Enter
              the Firebase web config and the selected supported Gemini model.
            </li>
            <li>
              Register your web app in App Check with reCAPTCHA Enterprise. Set
              its public website site key and allowed application domains. Keep
              Firebase AI Logic enforcement enabled.
            </li>
            <li>
              For localhost development, set{" "}
              <code>NEXT_PUBLIC_APPCHECK_DEBUG=true</code>. On your first
              approved cloud attempt, Firebase prints a debug token in your
              browser console. Register it under App Check → Manage debug
              tokens, then approve a fresh attempt. Keep that token private.
            </li>
            <li>
              Restart <code>npm run dev</code> after changing environment
              values. Restrict the Firebase client API key to the required APIs
              and your allowed web origins.
            </li>
          </ol>
          <p>
            Full instructions and troubleshooting are in{" "}
            <code>docs/SETUP.md</code>. See the official{" "}
            <a href="https://firebase.google.com/docs/ai-logic/hybrid/web/get-started">
              hybrid setup guide
            </a>{" "}
            and{" "}
            <a href="https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider">
              App Check guide
            </a>
            .
          </p>
        </section>
        <section>
          <h2>Chrome and model readiness</h2>
          <p>
            Use current desktop Google Chrome on localhost or HTTPS. Firefox can
            run the shell and approved cloud tests, but this integration needs
            Chrome’s Prompt API for on-device inference. Availability depends on
            your browser, hardware, policy and modality.
          </p>
          <ol>
            <li>
              Install or update Chrome yourself. Check{" "}
              <code>chrome://settings/help</code> and the{" "}
              <a href="https://developer.chrome.com/docs/ai/prompt-api">
                current Prompt API requirements
              </a>
              .
            </li>
            <li>
              Use Check readiness in the lab. For image testing, attach a valid
              image first, then check the matching modality.
            </li>
            <li>
              If the multimodal API is absent, follow Firebase’s localhost setup
              for{" "}
              <code>
                chrome://flags/#prompt-api-for-gemini-nano-multimodal-input
              </code>{" "}
              when that flag exists, then relaunch Chrome.
            </li>
            <li>
              Only click Initialize device model when you approve a potentially
              large download. Inspect <code>chrome://on-device-internals</code>{" "}
              if readiness fails.
            </li>
          </ol>
          <p>
            After the production app reports its offline files are ready, repair
            pages can reopen without connectivity. Gemini Nano additionally
            needs its own successful model setup. Offline caching is disabled in
            development.
          </p>
        </section>
        <section>
          <h2>Inspect the boundary</h2>
          <p>
            The privacy observatory shows measured routing, source and timing
            for saved inference attempts across the app. Optional community
            contributions, when configured, require a separate review of fixed
            choices; no private repair record is uploaded. Contributions are
            disabled by default and have no background upload queue.
          </p>
          <Link href="/observatory" className="button secondary">
            Open privacy observatory
          </Link>
        </section>
        <section>
          <h2>Your local records</h2>
          <p>
            The Inference Lab’s Clear lab data control deletes only lab
            preferences, traces and test input. It keeps repair passports and
            photographs. It does not delete browser-managed models or Firebase’s
            App Check debug token. Use your browser’s site-data settings for the
            latter.
          </p>
          <Link href="/lab" className="button secondary">
            Open Inference Lab
          </Link>
        </section>
      </section>
      <RepairDataControls />
    </>
  );
}
