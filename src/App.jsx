import { useEffect, useState } from "react";
import {
    connectWalletMetamask,
    registerDocument
} from "./utils/EthersUtils.js";
import { VerifyDocument } from "./components/VerifyDocument.jsx";

export default function App() {
    const [wallet, setWallet] = useState(null);
    const [connecting, setConnecting] = useState(false);
    const [documentHash, setDocumentHash] = useState("");
    const [registering, setRegistering] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!window.ethereum) {
            return;
        }

        function resetConnection() {
            setWallet(null);
            setMessage("");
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
        setConnecting(true);
        setError("");
        setMessage("");
        setWallet(null);

        try {
            const connectedWallet = await connectWalletMetamask();
            setWallet(connectedWallet);
        } catch (error) {
            setError(
                error.shortMessage ||
                error.message ||
                "Conectarea nu a reușit."
            );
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

        setRegistering(true);
        setError("");
        setMessage("");

        try {
            const receipt = await registerDocument(
                wallet.signer,
                documentHash.trim()
            );

            setMessage(
                `Document înregistrat. Tranzacție: ${receipt.hash}`
            );
        } catch (error) {
            if (
                error.code === 4001 ||
                error.code === "ACTION_REJECTED"
            ) {
                setError("Ai refuzat tranzacția în MetaMask.");
            } else {
                setError(
                    error.shortMessage ||
                    error.message ||
                    "Înregistrarea nu a reușit."
                );
            }
        } finally {
            setRegistering(false);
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
                            onChange={(event) =>
                                setDocumentHash(event.target.value)
                            }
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
                                ? "Se înregistrează..."
                                : "Înregistrează"}
                        </button>
                    </form>
                </section>
            )}

            {wallet && (
                <VerifyDocument provider={wallet.provider} />
            )}

            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
        </main>
    );
}