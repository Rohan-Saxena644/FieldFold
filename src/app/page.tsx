import { AppLink as Link } from "@/components/layout/app-link";
import {
  Cpu,
  Cloud,
  LockKeyhole,
  Microscope,
  NotebookPen,
  Cable,
} from "lucide-react";
import { setupStatus } from "@/lib/firebase/config";

export default function Overview() {
  const setup = setupStatus();
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">A SECOND LIFE STARTS WITH A CLOSER LOOK</p>
          <h1>Your repair workbench.</h1>
        </div>
        <span className="pill">Workshop edition</span>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <span className="mono hero-label">OBSERVE. UNDERSTAND. KEEP.</span>
          <h2>
            Broken doesn’t
            <br />
            mean finished.
          </h2>
          <p>
            Repair knowledge deserves to last. FieldFold is a private field
            journal for the observations that give everyday devices another
            chance.
          </p>
          <Link className="button light" href="/repairs/new">
            <NotebookPen size={18} /> Start a repair
          </Link>
          <div className="hero-footnote">
            <LockKeyhole size={15} /> Your notes. Your device. Your decision to
            share.
          </div>
        </div>
        <div
          className="device-drawing"
          role="img"
          aria-label="Technical illustration of a keyboard with its spacebar highlighted, an example repair subject"
        >
          <div className="drawing-label mono">OBJECT STUDY / KEYBOARD</div>
          <svg viewBox="0 0 440 280" fill="none" aria-hidden="true">
            <path
              d="M36 75h344l25 140H16L36 75Z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M36 75 52 54h312l16 21M16 215l14 12h359l16-12"
              stroke="currentColor"
            />
            <path
              d="M214 54V29c0-10 24-8 24-20"
              stroke="currentColor"
              strokeWidth="2"
            />
            {[0, 1, 2, 3].map((row) => (
              <g key={row}>
                {Array.from({ length: 12 }, (_, col) => (
                  <rect
                    key={col}
                    x={46 + col * 27 - row * 2}
                    y={87 + row * 25}
                    width="21"
                    height="17"
                    rx="2"
                    stroke="currentColor"
                    opacity={0.45 + row * 0.1}
                  />
                ))}
              </g>
            ))}
            <rect
              x="116"
              y="186"
              width="175"
              height="18"
              rx="2"
              fill="#b8ca9b"
            />
            <path
              d="M42 186h24v18H42zM77 186h27v18H77zM305 186h27v18h-27zM343 186h31v18h-31z"
              stroke="currentColor"
            />
            <path d="M205 201v48h99" stroke="#b8ca9b" />
            <circle cx="205" cy="200" r="3" fill="#b8ca9b" />
            <text
              x="312"
              y="253"
              fill="#b8ca9b"
              fontSize="12"
              fontFamily="monospace"
            >
              OBSERVE
            </text>
          </svg>
          <div className="drawing-caption">
            <span>Small devices. Useful observations.</span>
            <span className="mono">ILLUSTRATION</span>
          </div>
        </div>
      </section>
      <section className="section-block">
        <div className="section-title">
          <h2>A deliberate boundary.</h2>
          <span className="muted">
            Three pathways. One principle: privacy first.
          </span>
        </div>
        <div className="pathways">
          <article>
            <Cpu size={22} />
            <span className="mono small">ONLY ON DEVICE</span>
            <h3>Private by default.</h3>
            <p>
              Photographs and editable notes are restricted to local inference.
              If the model is unavailable, they stay here.
            </p>
          </article>
          <article>
            <Cable size={22} />
            <span className="mono small">PREFER ON DEVICE</span>
            <h3>Flexible by permission.</h3>
            <p>
              Approved, non-sensitive fields can use the SDK’s genuine
              local-to-cloud fallback.
            </p>
          </article>
          <article>
            <Cloud size={22} />
            <span className="mono small">ONLY IN CLOUD</span>
            <h3>Connected with intent.</h3>
            <p>
              Review selected public repair reports alongside fixed choices
              about a symptom, then approve the exact cloud request.
            </p>
            <Link href="/evidence" className="text-link">
              Explore historical evidence
            </Link>
          </article>
        </div>
      </section>
      <div className="overview-bottom">
        <section className="setup-strip">
          <span className="icon-box">
            <Microscope />
          </span>
          <div>
            <h3>Start by checking the tools.</h3>
            <p>
              {setup.firebase && setup.appCheck && setup.model
                ? "Client configuration is present. Verify device readiness and actual inference in the lab."
                : "Repair records work now without AI. Configure Firebase when you want to try the optional inference tools."}
            </p>
            <Link href="/privacy" className="text-link">
              View setup & privacy
            </Link>
          </div>
        </section>
        <section className="coming-next">
          <NotebookPen size={22} />
          <h3>Pick up where you left off.</h3>
          <p>
            Keep observations, photographs, attempts and outcomes together. Your
            local library is ready whenever the next repair is.
          </p>
          <Link href="/repairs" className="text-link">
            Open repair library
          </Link>
        </section>
      </div>
    </>
  );
}
