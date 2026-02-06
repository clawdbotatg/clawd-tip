// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../contracts/CLAWDTip.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockCLAWD is ERC20 {
    constructor() ERC20("CLAWD", "CLAWD") {
        _mint(msg.sender, 100_000_000_000 * 1e18);
    }
}

contract CLAWDTipTest is Test {
    CLAWDTip public tipJar;
    MockCLAWD public clawd;

    address public owner = address(0xBEEF);
    address public alice = address(0xA11CE);
    address public bob = address(0xB0B);

    address constant DEAD = 0x000000000000000000000000000000000000dEaD;
    uint256 constant BURN_BPS = 500; // 5%

    function setUp() public {
        clawd = new MockCLAWD();
        tipJar = new CLAWDTip(address(clawd), BURN_BPS, owner);

        clawd.transfer(alice, 10_000_000 * 1e18);
        clawd.transfer(bob, 10_000_000 * 1e18);

        vm.prank(alice); clawd.approve(address(tipJar), type(uint256).max);
        vm.prank(bob); clawd.approve(address(tipJar), type(uint256).max);
    }

    function test_InitialState() public view {
        assertEq(tipJar.burnBps(), BURN_BPS);
        assertEq(tipJar.totalTips(), 0);
        assertEq(tipJar.totalTipped(), 0);
        assertEq(tipJar.totalBurned(), 0);
    }

    function test_Tip() public {
        uint256 amount = 100_000 * 1e18;
        uint256 expectedBurn = amount * BURN_BPS / 10000; // 5K
        uint256 expectedNet = amount - expectedBurn;       // 95K

        uint256 bobBefore = clawd.balanceOf(bob);
        uint256 deadBefore = clawd.balanceOf(DEAD);

        vm.prank(alice);
        tipJar.tip(bob, amount, "great work!");

        assertEq(clawd.balanceOf(bob), bobBefore + expectedNet);
        assertEq(clawd.balanceOf(DEAD), deadBefore + expectedBurn);
        assertEq(tipJar.totalTips(), 1);
        assertEq(tipJar.totalTipped(), amount);
        assertEq(tipJar.totalBurned(), expectedBurn);
    }

    function test_TipWithEmptyMessage() public {
        vm.prank(alice);
        tipJar.tip(bob, 1000 * 1e18, "");
        assertEq(tipJar.totalTips(), 1);
    }

    function test_CalculateBurn() public view {
        (uint256 burn, uint256 net) = tipJar.calculateBurn(100_000 * 1e18);
        assertEq(burn, 5_000 * 1e18);
        assertEq(net, 95_000 * 1e18);
    }

    function test_RevertSelfTip() public {
        vm.prank(alice);
        vm.expectRevert("Can't tip yourself");
        tipJar.tip(alice, 1000 * 1e18, "");
    }

    function test_RevertZeroAmount() public {
        vm.prank(alice);
        vm.expectRevert("Amount > 0");
        tipJar.tip(bob, 0, "");
    }

    function test_RevertZeroAddress() public {
        vm.prank(alice);
        vm.expectRevert("Invalid recipient");
        tipJar.tip(address(0), 1000 * 1e18, "");
    }

    function test_RevertLongMessage() public {
        // 281 chars
        bytes memory longMsg = new bytes(281);
        for (uint i = 0; i < 281; i++) longMsg[i] = "A";

        vm.prank(alice);
        vm.expectRevert("Message too long");
        tipJar.tip(bob, 1000 * 1e18, string(longMsg));
    }

    function test_AdminSetBurnBps() public {
        vm.prank(owner);
        tipJar.setBurnBps(1000); // 10%
        assertEq(tipJar.burnBps(), 1000);
    }

    function test_RevertBurnBpsTooHigh() public {
        vm.prank(owner);
        vm.expectRevert("Max 50%");
        tipJar.setBurnBps(5001);
    }

    function test_MultipleTips() public {
        vm.prank(alice);
        tipJar.tip(bob, 10_000 * 1e18, "tip 1");
        vm.prank(bob);
        tipJar.tip(alice, 5_000 * 1e18, "tip 2");

        assertEq(tipJar.totalTips(), 2);
        assertEq(tipJar.totalTipped(), 15_000 * 1e18);
    }
}
