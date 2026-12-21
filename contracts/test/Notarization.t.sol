// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {DocumentRegistry} from "../src/DocumentRegistry.sol";
import {RegistrationService} from "../src/RegistrationService.sol";

contract NotarizationTest is Test {
    DocumentRegistry internal registry;
    RegistrationService internal service;

    address internal admin = makeAddr("admin");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    uint256 internal constant FEE = 0.001 ether;
    uint256 internal constant INITIAL_BALANCE = 10 ether;

    bytes32 internal constant DOCUMENT_HASH =
        0x8485aa2a75d4efcce2b1cc4d735cc6bd18f665d91b69a8c811c1158de8ef7586;

    function setUp() public {
        vm.startPrank(admin);

        registry = new DocumentRegistry();
        service = new RegistrationService(address(registry), FEE);

        registry.setRegistrationService(address(service));

        vm.stopPrank();

        vm.deal(alice, INITIAL_BALANCE);
        vm.deal(bob, INITIAL_BALANCE);
        vm.deal(admin, 0);
    }

    function test_InitialConfiguration() public view {
        assertEq(registry.admin(), admin);
        assertEq(service.admin(), admin);
        assertEq(registry.registrationService(), address(service));
        assertEq(address(service.registry()), address(registry));
        assertEq(service.registrationFee(), FEE);
    }

    function test_CalculateDocumentHash() public view {
        bytes32 result = registry.calculateDocumentHash(
            bytes("Documentul meu de proba")
        );

        assertEq(result, DOCUMENT_HASH);
    }

    function test_UnregisteredDocument() public view {
        assertFalse(registry.verifyDocument(DOCUMENT_HASH));

        (address registeredBy, uint256 registeredAt) =
            registry.documents(DOCUMENT_HASH);

        assertEq(registeredBy, address(0));
        assertEq(registeredAt, 0);
    }

    function test_RegisterDocumentStoresDataAndFee() public {
        uint256 expectedTimestamp = block.timestamp;

        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        (address registeredBy, uint256 registeredAt) =
            registry.documents(DOCUMENT_HASH);

        assertTrue(registry.verifyDocument(DOCUMENT_HASH));
        assertEq(registeredBy, alice);
        assertEq(registeredAt, expectedTimestamp);

        assertEq(address(service).balance, FEE);
        assertEq(address(registry).balance, 0);
        assertEq(alice.balance, INITIAL_BALANCE - FEE);
    }

    function test_RegistrationEmitsEvents() public {
        vm.expectEmit(true, true, false, true, address(service));
        emit RegistrationService.RegistrationPaid(
            DOCUMENT_HASH,
            alice,
            FEE
        );

        vm.expectEmit(true, true, false, true, address(registry));
        emit DocumentRegistry.DocumentRegistered(
            DOCUMENT_HASH,
            alice,
            block.timestamp
        );

        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);
    }

    function test_RevertWhen_DocumentAlreadyRegistered() public {
        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        uint256 bobBalanceBefore = bob.balance;

        vm.prank(bob);
        vm.expectRevert("Document already registered");
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        (address registeredBy,) = registry.documents(DOCUMENT_HASH);

        assertEq(registeredBy, alice);
        assertEq(address(service).balance, FEE);
        assertEq(bob.balance, bobBalanceBefore);
    }

    function test_RevertWhen_FeeTooLow() public {
        vm.prank(alice);
        vm.expectRevert("Incorrect registration fee");
        service.registerDocument{value: FEE - 1}(DOCUMENT_HASH);

        assertFalse(registry.verifyDocument(DOCUMENT_HASH));
        assertEq(address(service).balance, 0);
        assertEq(alice.balance, INITIAL_BALANCE);
    }

    function test_RevertWhen_FeeTooHigh() public {
        vm.prank(alice);
        vm.expectRevert("Incorrect registration fee");
        service.registerDocument{value: FEE + 1}(DOCUMENT_HASH);

        assertFalse(registry.verifyDocument(DOCUMENT_HASH));
        assertEq(address(service).balance, 0);
        assertEq(alice.balance, INITIAL_BALANCE);
    }

    function test_RevertWhen_RegistryCalledDirectly() public {
        vm.prank(alice);
        vm.expectRevert("Only registration service");
        registry.registerDocument(DOCUMENT_HASH, alice);

        assertFalse(registry.verifyDocument(DOCUMENT_HASH));
    }

    function test_RevertWhen_InvalidUserAddress() public {
        vm.prank(address(service));
        vm.expectRevert("Invalid user address");
        registry.registerDocument(DOCUMENT_HASH, address(0));

        assertFalse(registry.verifyDocument(DOCUMENT_HASH));
    }

    function test_RevertWhen_NonAdminChangesService() public {
        vm.prank(alice);
        vm.expectRevert("Only admin");
        registry.setRegistrationService(alice);

        assertEq(registry.registrationService(), address(service));
    }

    function test_RevertWhen_ZeroServiceAddress() public {
        vm.prank(admin);
        vm.expectRevert("Invalid service address");
        registry.setRegistrationService(address(0));

        assertEq(registry.registrationService(), address(service));
    }

    function test_ServiceChangeEmitsEvent() public {
        vm.startPrank(admin);

        RegistrationService newService =
            new RegistrationService(address(registry), FEE);

        vm.expectEmit(true, true, false, true, address(registry));
        emit DocumentRegistry.RegistrationServiceChanged(
            address(service),
            address(newService)
        );

        registry.setRegistrationService(address(newService));

        vm.stopPrank();

        assertEq(
            registry.registrationService(),
            address(newService)
        );
    }

    function test_AdminWithdrawsFeesAndCannotWithdrawTwice() public {
        bytes32 secondHash = keccak256("Al doilea document");

        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        vm.prank(bob);
        service.registerDocument{value: FEE}(secondHash);

        uint256 totalFees = 2 * FEE;
        uint256 adminBalanceBefore = admin.balance;

        vm.expectEmit(true, false, false, true, address(service));
        emit RegistrationService.FeesWithdrawn(admin, totalFees);

        vm.prank(admin);
        service.withdrawFees();

        assertEq(address(service).balance, 0);
        assertEq(admin.balance, adminBalanceBefore + totalFees);

        vm.prank(admin);
        vm.expectRevert("No fees to withdraw");
        service.withdrawFees();
    }

    function test_RevertWhen_NonAdminWithdraws() public {
        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        vm.prank(bob);
        vm.expectRevert("Only admin");
        service.withdrawFees();

        assertEq(address(service).balance, FEE);
        assertEq(bob.balance, INITIAL_BALANCE);
    }

    function test_RevertWhen_NoFeesToWithdraw() public {
        vm.prank(admin);
        vm.expectRevert("No fees to withdraw");
        service.withdrawFees();
    }

    function test_FeesAccumulateForAdmin() public {
        bytes32 secondHash = keccak256("Al doilea document");

        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        vm.prank(bob);
        service.registerDocument{value: FEE}(secondHash);

        assertEq(service.pendingWithdrawals(admin), 2 * FEE);
        assertEq(service.pendingWithdrawals(alice), 0);
        assertEq(service.pendingWithdrawals(bob), 0);
        assertEq(address(service).balance, 2 * FEE);
    }

    function test_DuplicateDoesNotIncreasePendingWithdrawals() public {
        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        vm.prank(bob);
        vm.expectRevert("Document already registered");
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        assertEq(service.pendingWithdrawals(admin), FEE);
        assertEq(address(service).balance, FEE);
        assertEq(bob.balance, INITIAL_BALANCE);
    }

    function test_WithdrawOnlyRecordedFees() public {
        vm.prank(alice);
        service.registerDocument{value: FEE}(DOCUMENT_HASH);

        uint256 extraEther = 1 ether;

        vm.deal(address(service), FEE + extraEther);

        uint256 adminBalanceBefore = admin.balance;

        vm.prank(admin);
        service.withdrawFees();

        assertEq(service.pendingWithdrawals(admin), 0);
        assertEq(admin.balance, adminBalanceBefore + FEE);
        assertEq(address(service).balance, extraEther);

        vm.prank(admin);
        vm.expectRevert("No fees to withdraw");
        service.withdrawFees();

        assertEq(address(service).balance, extraEther);
    }
}