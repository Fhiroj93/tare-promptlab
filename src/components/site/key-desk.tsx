"use client";

import { useEffect, useId, useRef, type FormEvent } from "react";
import { PROVIDERS, PROVIDER_LIST } from "@/lib/ai/providers";
import { useAiConnect } from "@/lib/ai/session";
import type { ProviderId } from "@/lib/ai/types";
import { closeKeyDesk, useKeyDesk } from "@/lib/shop/key-desk";
import { shortName } from "@/lib/shop/names";

/** Asks for the visitor's own key and says in plain words where it goes. */
export function KeyDesk() {
  const id = useId();
  const { wanted } = useKeyDesk();
  const connect = useAiConnect();
  const { session, status, error, provider, setProvider } = connect;
  const dialog = useRef<HTMLDialogElement>(null);
  const isCustom = provider === "custom";
  const { keyUrl, keyHint } = PROVIDERS[provider];
  // A key for another company does not help, so the form is shown again.
  const isConnected = session !== null && (wanted === null || session.provider === wanted);

  useEffect(() => {
    if (wanted) setProvider(wanted);
    dialog.current?.showModal();
  }, [wanted, setProvider]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((await connect.submit()) && wanted) closeKeyDesk();
  }

  return (
    <dialog ref={dialog} className="desk" onClose={closeKeyDesk} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{isConnected ? `Connected to ${shortName(session)}` : "Use your own key"}</h2>
      {isConnected ? (
        <>
          <p>Texts go to {shortName(session)} only when you press a button that says so.</p>
          <label htmlFor={`${id}-pick`}>Model for rewriting and testing</label>
          <select id={`${id}-pick`} value={session.model} onChange={(event) => connect.chooseModel(event.target.value)}>
            {!connect.models.some((model) => model.id === session.model) && <option value={session.model}>{session.model}</option>}
            {connect.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>
          <div className="desk-buttons">
            <button type="button" className="plate is-main" onClick={closeKeyDesk} autoFocus>
              Back to work
            </button>
            <button type="button" className="plate" onClick={connect.disconnect}>
              Forget key
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={(event) => void submit(event)} autoComplete="off">
          <p>You need one only to run prompts, to let a model rewrite them, and for exact counts of models that keep their tokenizer private.</p>
          <label htmlFor={`${id}-provider`}>Who runs the model?</label>
          <select id={`${id}-provider`} value={provider} onChange={(event) => setProvider(event.target.value as ProviderId)}>
            {PROVIDER_LIST.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          {isCustom && (
            <>
              <label htmlFor={`${id}-url`}>Address</label>
              <input id={`${id}-url`} type="url" value={connect.baseUrl} onChange={(event) => connect.setBaseUrl(event.target.value)} placeholder="https://openrouter.ai/api/v1" required />
              <label htmlFor={`${id}-model`}>Name of the model</label>
              <input id={`${id}-model`} value={connect.customModel} onChange={(event) => connect.setCustomModel(event.target.value)} spellCheck={false} />
            </>
          )}
          <label htmlFor={`${id}-key`}>API key{isCustom && ", if it needs one"}</label>
          <input id={`${id}-key`} type="password" autoComplete="off" value={connect.apiKey} onChange={(event) => connect.setApiKey(event.target.value)} required={!isCustom} aria-describedby={`${id}-truth`} />
          <p className="desk-hint">
            {keyHint}{" "}
            {keyUrl && (
              <a href={keyUrl} target="_blank" rel="noreferrer">
                Get a key
              </a>
            )}
          </p>
          <label className="desk-tick">
            <input type="checkbox" checked={connect.remember} onChange={(event) => connect.setRemember(event.target.checked)} />
            Remember until I close this tab
          </label>
          <p id={`${id}-truth`} className="desk-truth">
            Your key goes straight from this browser to the provider you picked. It is never sent to our server. It is gone when you reload the page, unless you tick the box.
          </p>
          {error && (
            <p role="alert" className="alert">
              {error.message}
            </p>
          )}
          <div className="desk-buttons">
            <button type="submit" className="plate is-main" disabled={status === "checking"}>
              {status === "checking" ? "Checking the key" : "Connect"}
            </button>
            <button type="button" className="plate" onClick={closeKeyDesk}>
              Not now
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
