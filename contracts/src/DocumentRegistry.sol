// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

contract DocumentRegistry {
    struct Document {
        address registeredBy;
        uint256 registeredAt;
    }

    mapping(bytes32 => Document) public documents;

    event DocumentRegistered(
        bytes32 indexed documentHash,
        address indexed registeredBy,
        uint256 registeredAt
    );

    modifier notRegistered(bytes32 documentHash) {
        require(
            documents[documentHash].registeredBy == address(0),
            "Document already registered"
        );
        _;
    }

    function registerDocument(bytes32 documentHash)
        external
        notRegistered(documentHash)
    {
        documents[documentHash] = Document({
            registeredBy: msg.sender,
            registeredAt: block.timestamp
        });

        emit DocumentRegistered(
            documentHash,
            msg.sender,
            block.timestamp
        );
    }
}