// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CLAWDTip
 * @notice Onchain tipping with $CLAWD. Send tips with messages.
 *         A small % is burned (sent to dead address) on every tip.
 */
contract CLAWDTip is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable clawd;
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;

    uint256 public burnBps;          // basis points burned (e.g., 100 = 1%)
    uint256 public totalTips;        // count
    uint256 public totalTipped;      // lifetime CLAWD tipped
    uint256 public totalBurned;      // lifetime CLAWD burned via tips

    event Tipped(address indexed from, address indexed to, uint256 amount, uint256 burned, string message);
    event BurnBpsUpdated(uint256 newBps);

    constructor(
        address _clawd,
        uint256 _burnBps,
        address _owner
    ) Ownable(_owner) {
        require(_burnBps <= 5000, "Max 50%");
        clawd = IERC20(_clawd);
        burnBps = _burnBps;
    }

    // ── Tip ─────────────────────────────────────────────────────
    function tip(address to, uint256 amount, string calldata message) external nonReentrant {
        require(to != address(0), "Invalid recipient");
        require(to != msg.sender, "Can't tip yourself");
        require(amount > 0, "Amount > 0");
        require(bytes(message).length <= 280, "Message too long");

        uint256 burnAmount = (amount * burnBps) / 10000;
        uint256 tipAmount = amount - burnAmount;

        clawd.safeTransferFrom(msg.sender, to, tipAmount);
        if (burnAmount > 0) {
            clawd.safeTransferFrom(msg.sender, DEAD, burnAmount);
            totalBurned += burnAmount;
        }

        totalTips++;
        totalTipped += amount;

        emit Tipped(msg.sender, to, amount, burnAmount, message);
    }

    // ── Views ───────────────────────────────────────────────────
    function calculateBurn(uint256 amount) external view returns (uint256 burn, uint256 net) {
        burn = (amount * burnBps) / 10000;
        net = amount - burn;
    }

    // ── Admin ───────────────────────────────────────────────────
    function setBurnBps(uint256 _newBps) external onlyOwner {
        require(_newBps <= 5000, "Max 50%");
        burnBps = _newBps;
        emit BurnBpsUpdated(_newBps);
    }
}
