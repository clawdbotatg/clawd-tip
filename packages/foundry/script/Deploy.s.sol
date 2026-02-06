//SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./DeployHelpers.s.sol";
import { DeployCLAWDTip } from "./DeployCLAWDTip.s.sol";

contract DeployScript is ScaffoldETHDeploy {
  function run() external {
    DeployCLAWDTip deployTip = new DeployCLAWDTip();
    deployTip.run();
  }
}
