import { ethers } from "ethers";
import addresses from "../contracts/addresses.json";
import serviceArtifact from "../contracts/RegistrationService.json";
import registryArtifact from "../contracts/DocumentRegistry.json";

export async function connectWalletMetamask() {
    if (!window.ethereum) {
        throw new Error("MetaMask nu este disponibil în acest browser.");
    }

    await window.ethereum.request({
        method: "eth_requestAccounts"
    });

    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    if (network.chainId !== 31337n) {
        throw new Error("Selectează rețeaua Anvil în MetaMask.");
    }

    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    const balanceWei = await provider.getBalance(address);

    return {
        provider,
        signer,
        address,
        balance: ethers.formatEther(balanceWei)
    };
}

export async function registerDocument(
  signer,
  documentHash,
  onProgress = () => {}
) {
  onProgress("preparing");

  if (!ethers.isHexString(documentHash, 32)) {
      throw new Error(
          "Introdu un hash valid: 0x urmat de 64 de caractere hexazecimale."
      );
  }

  const provider = signer.provider;
  const network = await provider.getNetwork();

  if (network.chainId !== BigInt(addresses.chainId)) {
      throw new Error("Selectează rețeaua Anvil în MetaMask.");
  }

  const code = await provider.getCode(addresses.registrationService);

  if (code === "0x") {
      throw new Error(
          "Serviciul nu există la adresa configurată pe această rețea."
      );
  }

  const service = new ethers.Contract(
      addresses.registrationService,
      serviceArtifact.abi,
      signer
  );

  const fee = await service.registrationFee();

  onProgress("awaitingApproval");

  const transaction = await service.registerDocument(
      documentHash,
      { value: fee }
  );

  onProgress("pending", transaction.hash);

  const receipt = await transaction.wait();

  if (!receipt || receipt.status !== 1) {
      const error = new Error(
          "Nu s-a obținut o confirmare de succes."
      );

      error.receipt = receipt;
      throw error;
  }

  return receipt;
}

export async function verifyDocument(provider, documentHash) {
  if (!ethers.isHexString(documentHash, 32)) {
      throw new Error(
          "Introdu un hash valid: 0x urmat de 64 de caractere hexazecimale."
      );
  }

  const network = await provider.getNetwork();

  if (network.chainId !== BigInt(addresses.chainId)) {
      throw new Error("Selectează rețeaua Anvil în MetaMask.");
  }

  const code = await provider.getCode(addresses.documentRegistry);

  if (code === "0x") {
      throw new Error(
          "Registrul nu există la adresa configurată pe această rețea."
      );
  }

  const registry = new ethers.Contract(
      addresses.documentRegistry,
      registryArtifact.abi,
      provider
  );

  const exists = await registry.verifyDocument(documentHash);

  if (!exists) {
      return { exists: false };
  }

  const document = await registry.documents(documentHash);

  return {
      exists: true,
      registeredBy: document.registeredBy,
      registeredAt: Number(document.registeredAt)
  };
}

export function getErrorMessage(error) {
  if (
      error?.code === 4001 ||
      error?.code === "ACTION_REJECTED"
  ) {
      return "Ai refuzat cererea în MetaMask.";
  }

  if (error?.code === "INSUFFICIENT_FUNDS") {
      return "Sold insuficient pentru taxă și gazul tranzacției.";
  }

  if (error?.code === "TRANSACTION_REPLACED") {
      return (
          "Tranzacția a fost înlocuită sau anulată. " +
          "Verifică activitatea din MetaMask."
      );
  }

  const reason = error?.reason || error?.revert?.args?.[0];

  const contractMessages = {
      "Document already registered":
          "Documentul este deja înregistrat.",
      "Incorrect registration fee":
          "Taxa trimisă nu corespunde taxei contractului.",
      "Only registration service":
          "Serviciul nu este autorizat în registru.",
      "Only admin":
          "Operațiunea este permisă numai administratorului."
  };

  if (reason && contractMessages[reason]) {
      return contractMessages[reason];
  }

  if (error?.receipt?.status === 0) {
      return "Tranzacția a fost inclusă în bloc, dar a eșuat.";
  }

  return (
      reason ||
      error?.shortMessage ||
      error?.message ||
      "Operațiunea nu a reușit."
  );
}