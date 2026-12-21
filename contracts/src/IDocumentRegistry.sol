// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

interface IDocumentRegistry {
    function registerDocument(
        bytes32 documentHash,
        address registeredBy
    ) external;
}