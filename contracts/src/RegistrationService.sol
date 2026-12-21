// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {IDocumentRegistry} from "./IDocumentRegistry.sol";

contract RegistrationService {
    address public admin;
    IDocumentRegistry public registry;
    uint256 public registrationFee;

    mapping(address => uint256) public pendingWithdrawals;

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
        registry = IDocumentRegistry(registryAddress);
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

        pendingWithdrawals[admin] += msg.value;

        emit RegistrationPaid(documentHash, msg.sender, msg.value);

        registry.registerDocument(documentHash, msg.sender);
    }

    function withdrawFees()
        external
        onlyAdmin
    {
        uint256 amount = pendingWithdrawals[msg.sender];

        require(amount > 0, "No fees to withdraw");

        pendingWithdrawals[msg.sender] = 0;

        emit FeesWithdrawn(msg.sender, amount);

        (bool success,) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");
    }
}