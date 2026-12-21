// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {DocumentRegistry} from "./DocumentRegistry.sol";

contract RegistrationService {
    address public admin;
    DocumentRegistry public registry;
    uint256 public registrationFee;

    event RegistrationPaid(
        bytes32 indexed documentHash,
        address indexed registeredBy,
        uint256 amount
    );

    event FeesWithdrawn(
        address indexed recipient,
        uint256 amount
    );

    constructor(address registryAddress, uint256 fee) {
        require(
            registryAddress.code.length > 0,
            "Invalid registry address"
        );

        admin = msg.sender;
        registry = DocumentRegistry(registryAddress);
        registrationFee = fee;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    function registerDocument(bytes32 documentHash)
        external
        payable
    {
        require(msg.value == registrationFee, "Incorrect registration fee");

        emit RegistrationPaid(documentHash, msg.sender, msg.value);

        registry.registerDocument(documentHash, msg.sender);
    }

    function withdrawFees()
        external
        onlyAdmin
    {
        uint256 amount = address(this).balance;
        require(amount > 0, "No fees to withdraw");

        emit FeesWithdrawn(admin, amount);

        (bool success,) = payable(admin).call{value: amount}("");
        require(success, "Withdrawal failed");
    }
}