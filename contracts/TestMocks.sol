// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract TestToken {
    mapping(address=>uint256) public balanceOf;
    mapping(address=>mapping(address=>uint256)) public allowance;
    function mint(address to,uint256 amount) external {balanceOf[to]+=amount;}
    function approve(address spender,uint256 amount) external returns(bool){allowance[msg.sender][spender]=amount;return true;}
    function transfer(address to,uint256 amount) external returns(bool){require(balanceOf[msg.sender]>=amount);balanceOf[msg.sender]-=amount;balanceOf[to]+=amount;return true;}
    function transferFrom(address from,address to,uint256 amount) external returns(bool){require(balanceOf[from]>=amount&&allowance[from][msg.sender]>=amount);allowance[from][msg.sender]-=amount;balanceOf[from]-=amount;balanceOf[to]+=amount;return true;}
}
contract TestRouter {
    uint256 public numerator=2;
    function setNumerator(uint256 value) external {numerator=value;}
    function swapExactTokensForTokens(uint256 amountIn,uint256,address[] calldata route,address to,uint256) external returns(uint256[] memory amounts){
        TestToken(route[0]).transferFrom(msg.sender,address(this),amountIn);
        TestToken(route[1]).mint(to,amountIn*numerator);
        amounts=new uint256[](2);amounts[0]=amountIn;amounts[1]=amountIn*numerator;
    }
}
