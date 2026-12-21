import { useState } from "react";
import { verifyDocument } from "../utils/EthersUtils.js";

export function VerifyDocument({ provider }) {
    const [documentHash, setDocumentHash] = useState("");
    const [result, setResult] = useState(null);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState("");

    async function handleVerify(event) {
        event.preventDefault();

        setChecking(true);
        setError("");
        setResult(null);

        try {
            const document = await verifyDocument(
                provider,
                documentHash.trim()
            );

            setResult(document);
        } catch (error) {
            setError(
                error.shortMessage ||
                error.message ||
                "Verificarea nu a reușit."
            );
        } finally {
            setChecking(false);
        }
    }

    return (
        <section>
            <h2>Verifică un document</h2>

            <form onSubmit={handleVerify}>
                <label htmlFor="verification-hash">
                    Hash-ul documentului
                </label>

                <input
                    id="verification-hash"
                    type="text"
                    value={documentHash}
                    onChange={(event) => {
                        setDocumentHash(event.target.value);
                        setResult(null);
                        setError("");
                    }}
                    placeholder="0x..."
                    disabled={checking}
                    required
                />

                <button type="submit" disabled={checking}>
                    {checking ? "Se verifică..." : "Verifică"}
                </button>
            </form>

            {result && (
                <div role="status">
                    {result.exists ? (
                        <>
                            <p>Documentul este înregistrat.</p>
                            <p>
                                <strong>Înregistrat de:</strong>{" "}
                                {result.registeredBy}
                            </p>
                            <p>
                                <strong>Data înregistrării:</strong>{" "}
                                {new Date(
                                    result.registeredAt * 1000
                                ).toLocaleString("ro-RO")}
                            </p>
                        </>
                    ) : (
                        <p>Documentul nu este înregistrat.</p>
                    )}
                </div>
            )}

            {error && <p role="alert">{error}</p>}
        </section>
    );
}