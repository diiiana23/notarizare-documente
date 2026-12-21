import { useEffect, useRef, useState } from "react";
import {
    connectWalletMetamask,
    registerDocument,
    getErrorMessage
} from "./utils/EthersUtils.js";
import { VerifyDocument } from "./components/VerifyDocument.jsx";

const STATUS_MESSAGES = {
    preparing: "Se verifică datele și se pregătește tranzacția.",
    awaitingApproval: "Așteaptă aprobarea ta în MetaMask.",
    pending: "Tranzacție trimisă. Se așteaptă includerea în bloc.",
    confirmed: "Document înregistrat. Tranzacția a fost confirmată în bloc.",
    rejected: "Ai refuzat trimiterea tranzacției.",
    failed: "Înregistrarea nu a reușit.",
    unknown:
        "Tranzacția a fost trimisă, dar rezultatul nu a putut fi confirmat. Verifică activitatea din MetaMask."
};

export default function App() {
    const [wallet, setWallet] = useState(null);
    const [connecting, setConnecting] = useState(false);
    const [documentHash, setDocumentHash] = useState("");
    const [registering, setRegistering] = useState(false);
    const [transactionStatus, setTransactionStatus] = useState("idle");
    const [transactionHash, setTransactionHash] = useState("");
    const [error, setError] = useState("");

    const registrationAttempt = useRef(0);

    useEffect(() => {
        if (!window.ethereum) {
            return;
        }

        function resetConnection() {
            registrationAttempt.current += 1;

            setWallet(null);
            setRegistering(false);
            setTransactionStatus("idle");
            setTransactionHash("");
            setError("");
        }

        window.ethereum.on("accountsChanged", resetConnection);
        window.ethereum.on("chainChanged", resetConnection);

        return () => {
            window.ethereum.removeListener(
                "accountsChanged",
                resetConnection
            );
            window.ethereum.removeListener(
                "chainChanged",
                resetConnection
            );
        };
    }, []);

    async function handleConnect() {
        registrationAttempt.current += 1;

        setConnecting(true);
        setError("");
        setWallet(null);
        setTransactionStatus("idle");
        setTransactionHash("");

        try {
            const connectedWallet = await connectWalletMetamask();
            setWallet(connectedWallet);
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setConnecting(false);
        }
    }

    async function handleRegister(event) {
        event.preventDefault();

        if (!wallet) {
            setError("Conectează mai întâi MetaMask.");
            return;
        }

        const attempt = ++registrationAttempt.current;
        let submittedHash = "";

        setRegistering(true);
        setError("");
        setTransactionHash("");
        setTransactionStatus("preparing");

        try {
            const receipt = await registerDocument(
                wallet.signer,
                documentHash.trim(),
                (status, hash) => {
                    if (hash) {
                        submittedHash = hash;
                    }

                    if (attempt !== registrationAttempt.current) {
                        return;
                    }

                    setTransactionStatus(status);

                    if (hash) {
                        setTransactionHash(hash);
                    }
                }
            );

            if (attempt !== registrationAttempt.current) {
                return;
            }

            setTransactionHash(receipt.hash);
            setTransactionStatus("confirmed");
        } catch (error) {
            if (attempt !== registrationAttempt.current) {
                return;
            }

            if (
                error.code === 4001 ||
                error.code === "ACTION_REJECTED"
            ) {
                setTransactionStatus("rejected");
            } else if (error.receipt?.status === 0) {
                setTransactionStatus("failed");
            } else if (submittedHash) {
                setTransactionStatus("unknown");
            } else {
                setTransactionStatus("failed");
            }

            setError(getErrorMessage(error));
        } finally {
            if (attempt === registrationAttempt.current) {
                setRegistering(false);
            }
        }
    }

    return (
        <main>
            <p className="label">Proiect Blockchain · Tema 28</p>
            <h1>Notarizare de documente</h1>
            <p>
                Înregistrează amprenta unui document și verifică
                existența sa în registru.
            </p>

            <section>
                <h2>Portofel</h2>

                {!wallet && (
                    <button
                        type="button"
                        onClick={handleConnect}
                        disabled={connecting || registering}
                    >
                        {connecting
                            ? "Se conectează..."
                            : "Conectează MetaMask"}
                    </button>
                )}

                {wallet && (
                    <div>
                        <p>
                            <strong>Adresa:</strong> {wallet.address}
                        </p>
                        <p>
                            <strong>Sold la conectare:</strong>{" "}
                            {wallet.balance} ETH
                        </p>
                    </div>
                )}
            </section>

            {wallet && (
                <section>
                    <h2>Înregistrează un document</h2>

                    <form onSubmit={handleRegister}>
                        <label htmlFor="document-hash">
                            Hash-ul documentului
                        </label>

                        <input
                            id="document-hash"
                            type="text"
                            value={documentHash}
                            onChange={(event) => {
                                setDocumentHash(event.target.value);
                                setTransactionStatus("idle");
                                setTransactionHash("");
                                setError("");
                            }}
                            placeholder="0x..."
                            disabled={registering}
                            required
                        />

                        <p>
                            Înregistrarea necesită plata taxei
                            contractului și a gazului tranzacției.
                        </p>

                        <button
                            type="submit"
                            disabled={registering}
                        >
                            {registering
                                ? "Înregistrare în curs..."
                                : "Înregistrează"}
                        </button>
                    </form>
                </section>
            )}

            {transactionStatus !== "idle" && (
                <section aria-live="polite">
                    <h2>Starea tranzacției</h2>

                    <p>{STATUS_MESSAGES[transactionStatus]}</p>

                    {transactionHash && (
                        <p style={{ overflowWrap: "anywhere" }}>
                            <strong>Hash tranzacție:</strong>{" "}
                            {transactionHash}
                        </p>
                    )}
                </section>
            )}

            {wallet && (
                <VerifyDocument provider={wallet.provider} />
            )}

            {error && <p role="alert">{error}</p>}
        </main>
    );
}