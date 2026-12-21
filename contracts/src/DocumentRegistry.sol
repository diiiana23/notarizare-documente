// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;
import {IDocumentRegistry} from "./IDocumentRegistry.sol";

contract DocumentRegistry is IDocumentRegistry {
    struct Document {
        address registeredBy;
        uint256 registeredAt;
    }

    mapping(bytes32 => Document) public documents;

    address public admin;
    address public registrationService;

    constructor() {
        admin = msg.sender;
    }

    event DocumentRegistered(
        bytes32 indexed documentHash,
        address indexed registeredBy,
        uint256 registeredAt
    );

    event RegistrationServiceChanged(
        address indexed oldService,
        address indexed newService
    );

    modifier notRegistered(bytes32 documentHash) {
        _checkNotRegistered(documentHash);
        _;
    }

    function setRegistrationService(address serviceAddress)
        external
        onlyAdmin
    {
        require(serviceAddress != address(0), "Invalid service address");

        address oldService = registrationService;
        registrationService = serviceAddress;

        emit RegistrationServiceChanged(oldService, serviceAddress);
    }

    function registerDocument(
        bytes32 documentHash,
        address registeredBy
    )
        external
        override
        onlyRegistrationService
        notRegistered(documentHash)
    {
        require(registeredBy != address(0), "Invalid user address");

        _storeDocument(documentHash, registeredBy);
    }

  function verifyDocument(bytes32 documentHash)
        public
        view
        returns (bool)
    {
        return documents[documentHash].registeredBy != address(0);
    }

    function calculateDocumentHash(bytes memory documentContent)
        public
        pure
        returns (bytes32)
    {
        return keccak256(documentContent);
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyRegistrationService() {
        require(
            msg.sender == registrationService,
            "Only registration service"
        );
        _;
    }

    function _checkNotRegistered(bytes32 documentHash)
        private
        view
    {
        require(
            documents[documentHash].registeredBy == address(0),
            "Document already registered"
        );
    }

    function _storeDocument(bytes32 documentHash, address registeredBy)
        internal
    {
        documents[documentHash] = Document({
            registeredBy: registeredBy,
            registeredAt: block.timestamp
        });

        emit DocumentRegistered(
            documentHash,
            registeredBy,
            block.timestamp
        );
    }
}