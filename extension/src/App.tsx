/// <reference types="chrome" />

import { useState } from "react";
import type { CSSProperties } from "react";
import "./App.css";

interface ScanResult {
  label: "SAFE" | "SUSPICIOUS" | "SCAM";
  confidence: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  category: string;
  explanation: string[];
  recommendation: string;
}

interface ExtractedContent {
  text: string;
  source: "gmail" | "webpage";
}

function App() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");

  async function analyzeText(text: string, scanSource: string) {
    if (!text.trim()) {
      setError("No content available to scan.");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/shield/scan",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            source: scanSource,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Guardian API request failed.");
      }

      const data: ScanResult = await response.json();
      setResult(data);
    } catch (err) {
      console.error(err);

      setError(
        "Guardian API is offline. Start FastAPI and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function scanMessage() {
    const text = message.trim();

    if (!text) {
      setError("Paste a message before scanning.");
      return;
    }

    setSource("Manual message");

    await analyzeText(
      text,
      "Manual message"
    );
  }

  async function scanCurrentPage() {
    setError("");
    setResult(null);
    setSource("");
    setPageLoading(true);

    try {
      const tabs = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      const activeTab = tabs[0];

      if (!activeTab?.id) {
        throw new Error(
          "No active browser tab found."
        );
      }

      const url = activeTab.url || "";

      if (
        url.startsWith("chrome://") ||
        url.startsWith("edge://") ||
        url.startsWith("chrome-extension://")
      ) {
        throw new Error(
          "Guardian cannot scan browser system pages."
        );
      }

      const results =
        await chrome.scripting.executeScript({
          target: {
            tabId: activeTab.id,
          },

          func: (): ExtractedContent => {
            const hostname =
              window.location.hostname;

            if (
              hostname.includes(
                "mail.google.com"
              )
            ) {
              const subjectElement =
                document.querySelector(
                  "h2.hP"
                );

              const senderElement =
                document.querySelector(
                  ".gD"
                );

              const emailBodies =
                document.querySelectorAll(
                  ".a3s.aiL"
                );

              const subject =
                subjectElement
                  ?.textContent
                  ?.trim() || "";

              const senderName =
                senderElement
                  ?.getAttribute("name") ||
                senderElement
                  ?.textContent
                  ?.trim() ||
                "";

              const senderEmail =
                senderElement
                  ?.getAttribute("email") ||
                "";

              let body = "";

              if (emailBodies.length > 0) {
                const latestBody =
                  emailBodies[
                    emailBodies.length - 1
                  ];

                body =
                  latestBody
                    .textContent
                    ?.trim() || "";
              }

              const parts: string[] = [];

              if (
                senderName ||
                senderEmail
              ) {
                parts.push(
                  `Sender: ${senderName} ${senderEmail}`.trim()
                );
              }

              if (subject) {
                parts.push(
                  `Subject: ${subject}`
                );
              }

              if (body) {
                parts.push(
                  `Message:\n${body}`
                );
              }

              const emailText =
                parts.join("\n\n");

              if (emailText.trim()) {
                return {
                  text: emailText,
                  source: "gmail",
                };
              }
            }

            return {
              text:
                document.body?.innerText ||
                "",
              source: "webpage",
            };
          },
        });

      const extracted =
        results[0]?.result as
          | ExtractedContent
          | undefined;

      if (!extracted?.text?.trim()) {
        throw new Error(
          "No readable content was found on this page."
        );
      }

      const limitedText =
        extracted.text.slice(
          0,
          15000
        );

      const scanSource =
        extracted.source === "gmail"
          ? "Gmail email"
          : "Current webpage";

      setMessage(limitedText);
      setSource(scanSource);

      await analyzeText(
        limitedText,
        scanSource
      );
    } catch (err) {
      console.error(err);

      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(
          "Guardian could not scan this page."
        );
      }
    } finally {
      setPageLoading(false);
    }
  }

  function riskClass() {
    return (
      result?.label.toLowerCase() ||
      ""
    );
  }

  function riskSymbol() {
    if (result?.label === "SAFE") {
      return "✓";
    }

    if (
      result?.label ===
      "SUSPICIOUS"
    ) {
      return "!";
    }

    return "×";
  }

  function resultHeading() {
    if (result?.label === "SAFE") {
      return "Transaction looks clear";
    }

    if (
      result?.label ===
      "SUSPICIOUS"
    ) {
      return "Review before you act";
    }

    return "Potential financial threat";
  }

  const scoreStyle = result
    ? ({
        "--score": `${
          Math.round(
            result.confidence * 100
          ) * 3.6
        }deg`,
      } as CSSProperties)
    : undefined;

  return (
    <main className="guardian">

      <div className="money-glow glow-one" />
      <div className="money-glow glow-two" />


      <header className="topbar">

        <div className="logo-cube">
          <div className="logo-face">
            G
          </div>
        </div>

        <div className="brand">
          <h1>
            Financial Guardian
          </h1>

          <p>
            Protect • Verify • Grow
          </p>
        </div>

        <div className="live">
          <i />
          LIVE
        </div>

      </header>


      <section className="hero">

        <div
          className={`guardian-core ${
            result ? riskClass() : ""
          }`}
        >

          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />


          <div className="floating-coin floating-coin-left">
            $
          </div>


          <div className="shield-3d">

            <div className="shield-inner">

              <div className="money-coin">

                <div className="coin-face coin-face-front">
                  $
                </div>

                <div className="coin-thickness coin-thickness-one" />
                <div className="coin-thickness coin-thickness-two" />
                <div className="coin-thickness coin-thickness-three" />

                <div className="coin-face coin-face-back">
                  $
                </div>

              </div>

              <small>
                AI GUARDIAN
              </small>

            </div>

          </div>


          <div className="floating-coin floating-coin-right">
            $
          </div>

        </div>


        <span className="hero-label">
          FINANCIAL DEFENSE SYSTEM
        </span>

        <h2>
          Your money deserves{" "}
          <em>intelligence.</em>
        </h2>

        <p>
          Scan financial communications
          before money leaves your hands.
        </p>

      </section>


      <section className="glass-card">

        <button
          className="scan-email"
          onClick={scanCurrentPage}
          disabled={
            loading ||
            pageLoading
          }
        >

          <div className="scan-icon">
            {pageLoading
              ? "◌"
              : "✉"}
          </div>

          <div>
            <strong>
              {pageLoading
                ? "Reading financial content..."
                : "Scan Current Email / Page"}
            </strong>

            <span>
              Analyze the active page instantly
            </span>
          </div>

          <b>→</b>

        </button>


        <div className="or">
          <span />
          <small>OR</small>
          <span />
        </div>


        <label>
          PASTE FINANCIAL MESSAGE
        </label>


        <div className="message-box">

          <textarea
            value={message}
            onChange={(event) =>
              setMessage(
                event.target.value
              )
            }
            placeholder="Invoice, payment request, SMS or suspicious message..."
          />

          <small>
            {message.length} characters
          </small>

        </div>


        <button
          className="analyze"
          onClick={scanMessage}
          disabled={
            loading ||
            pageLoading
          }
        >

          <span>◆</span>

          {loading
            ? "Analyzing financial risk..."
            : "Analyze with Guardian"}

        </button>


        {source && (
          <div className="source">
            <span>✓</span>
            {source}
          </div>
        )}


        {error && (
          <div className="error">
            <strong>!</strong>
            {error}
          </div>
        )}

      </section>


      {(loading || pageLoading) && (
        <section className="analyzing">

          <div className="radar">

            <div className="radar-circle circle-one" />
            <div className="radar-circle circle-two" />

            <div className="radar-core">
              $
            </div>

            <div className="radar-line" />

          </div>


          <strong>
            Guardian is investigating
          </strong>

          <p>
            Checking urgency, payment
            language, credentials and
            financial intent.
          </p>


          <div className="loading-track">
            <div />
          </div>

        </section>
      )}


      {result && !loading && (
        <section
          className={`result ${riskClass()}`}
        >

          <div className="result-header">

            <div className="risk-badge">
              {riskSymbol()}
            </div>


            <div className="risk-copy">

              <span>
                {result.risk_level}
                {" "}
                FINANCIAL RISK
              </span>

              <h3>
                {resultHeading()}
              </h3>

              <p>
                {result.category}
              </p>

            </div>


            <div
              className="score-ring"
              style={scoreStyle}
            >

              <div>

                <strong>
                  {Math.round(
                    result.confidence *
                      100
                  )}
                  %
                </strong>

                <small>
                  CONFIDENCE
                </small>

              </div>

            </div>

          </div>


          <div className="result-line" />


          <span className="section-title">
            GUARDIAN SIGNALS
          </span>


          <div className="signals">

            {result.explanation.map(
              (item, index) => (

                <div
                  className="signal"
                  key={index}
                >

                  <span>✓</span>

                  <p>
                    {item}
                  </p>

                </div>

              )
            )}

          </div>


          <div className="recommendation">

            <div>
              !
            </div>

            <section>

              <span>
                RECOMMENDED ACTION
              </span>

              <p>
                {result.recommendation}
              </p>

            </section>

          </div>

        </section>
      )}


      <footer>

        <span>
          <i />
          Guardian API connected
        </span>

        <span>
          SECURE FINANCE AI
        </span>

      </footer>

    </main>
  );
}

export default App;