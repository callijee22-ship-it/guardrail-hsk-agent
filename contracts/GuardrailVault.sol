// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address,uint256) external returns (bool);
    function approve(address,uint256) external returns (bool);
}
interface IV2Router {
    function swapExactTokensForTokens(uint256,uint256,address[] calldata,address,uint256) external returns(uint256[] memory);
}

/// @notice Hackathon prototype. Owner-signed quotes, raw-token spending caps,
/// a fixed token pair/router and short validity bound each keeper execution.
/// The reference quote is owner-attested, not an independent on-chain oracle.
contract GuardrailVault {
    address public immutable owner;
    address public immutable router;
    address public immutable tokenIn;
    address public immutable tokenOut;
    uint256 public immutable perTradeLimit;
    uint256 public immutable dailyLimit;
    uint256 public immutable maxSlippageBps;
    address public executor;
    bool public paused;
    uint256 private entered;
    mapping(uint256=>uint256) public spentByDay;
    mapping(uint256=>bool) public usedNonces;
    bytes32 public immutable DOMAIN_SEPARATOR;
    bytes32 public constant ORDER_TYPEHASH=keccak256("Order(uint256 amountIn,uint256 quotedOut,uint256 minOut,uint256 deadline,uint256 nonce)");
    event TradeExecuted(uint256 indexed nonce,uint256 amountIn,uint256 receivedOut);
    event Paused(bool value);
    event ExecutorChanged(address executor);
    event Withdrawn(address indexed token,uint256 amount);
    modifier onlyOwner(){require(msg.sender==owner,"OWNER");_;}
    modifier locked(){require(entered==0,"REENTRANCY");entered=1;_;entered=0;}
    constructor(address r,address ti,address to,uint256 perTrade,uint256 daily,uint256 slippage){
        require(r.code.length>0&&ti.code.length>0&&to.code.length>0&&ti!=to,"CONTRACTS");
        require(perTrade>0&&daily>=perTrade&&slippage<=1000,"POLICY");
        owner=msg.sender;executor=msg.sender;router=r;tokenIn=ti;tokenOut=to;
        perTradeLimit=perTrade;dailyLimit=daily;maxSlippageBps=slippage;
        DOMAIN_SEPARATOR=keccak256(abi.encode(keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),keccak256("GuardrailVault"),keccak256("1"),block.chainid,address(this)));
    }
    function setExecutor(address next) external onlyOwner {require(next!=address(0),"ZERO");executor=next;emit ExecutorChanged(next);}
    function setPaused(bool value) external onlyOwner {paused=value;emit Paused(value);}
    function orderDigest(uint256 amountIn,uint256 quotedOut,uint256 minOut,uint256 deadline,uint256 nonce) public view returns(bytes32){
        return keccak256(abi.encodePacked("\x19\x01",DOMAIN_SEPARATOR,keccak256(abi.encode(ORDER_TYPEHASH,amountIn,quotedOut,minOut,deadline,nonce))));
    }
    function execute(uint256 amountIn,uint256 quotedOut,uint256 minOut,uint256 deadline,uint256 nonce,bytes calldata signature) external locked {
        require(msg.sender==executor,"EXECUTOR");require(!paused,"PAUSED");
        require(deadline>=block.timestamp&&deadline<=block.timestamp+60,"DEADLINE");
        require(!usedNonces[nonce],"REPLAY");require(amountIn>0&&amountIn<=perTradeLimit,"TRADE_LIMIT");
        uint256 day=block.timestamp/1 days;require(spentByDay[day]+amountIn<=dailyLimit,"DAILY_LIMIT");
        require(quotedOut>0&&minOut>0&&minOut>=(quotedOut*(10000-maxSlippageBps)+9999)/10000,"SLIPPAGE");
        require(signature.length==65,"SIGNATURE");
        bytes32 r;bytes32 s;uint8 v;assembly {r:=calldataload(signature.offset) s:=calldataload(add(signature.offset,32)) v:=byte(0,calldataload(add(signature.offset,64)))}
        require(uint256(s)<=0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0&& (v==27||v==28),"SIGNATURE");
        require(ecrecover(orderDigest(amountIn,quotedOut,minOut,deadline,nonce),v,r,s)==owner,"QUOTE_SIGNER");
        usedNonces[nonce]=true;spentByDay[day]+=amountIn;
        uint256 beforeBalance=IERC20(tokenOut).balanceOf(address(this));
        _tokenCall(tokenIn,abi.encodeCall(IERC20.approve,(router,0)));
        _tokenCall(tokenIn,abi.encodeCall(IERC20.approve,(router,amountIn)));
        address[] memory route=new address[](2);route[0]=tokenIn;route[1]=tokenOut;
        IV2Router(router).swapExactTokensForTokens(amountIn,minOut,route,address(this),deadline);
        _tokenCall(tokenIn,abi.encodeCall(IERC20.approve,(router,0)));
        uint256 received=IERC20(tokenOut).balanceOf(address(this))-beforeBalance;
        require(received>=minOut,"RECEIVED");emit TradeExecuted(nonce,amountIn,received);
    }
    function withdraw(address token,uint256 amount) external onlyOwner locked {_tokenCall(token,abi.encodeCall(IERC20.transfer,(owner,amount)));emit Withdrawn(token,amount);}
    function _tokenCall(address token,bytes memory data) private {require(token.code.length>0,"TOKEN");(bool ok,bytes memory result)=token.call(data);require(ok&&(result.length==0||abi.decode(result,(bool))),"TOKEN_CALL");}
}
