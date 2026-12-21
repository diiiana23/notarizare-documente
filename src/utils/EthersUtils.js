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

export async function registerDocument(signer, documentHash) {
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

  const transaction = await service.registerDocument(
      documentHash,
      { value: fee }
  );

  return transaction.wait();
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