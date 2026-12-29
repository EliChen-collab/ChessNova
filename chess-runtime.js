/* ChessNova playable chess runtime — chess.js supplies complete legal move validation. */
var chessGame = null;
var chessSelected = null;
var chessBotThinking = false;
var chessBotTimer = null;
var chessPaused = false;
var chessResult = null;
var chessRated = false;
var chessPlayerRating = Number(localStorage.getItem("chessnova-rating") || 1200);
var chessPlayerRD = Number(localStorage.getItem("chessnova-rd") || 350);
var chessStats = (function(){
  try {
    var saved=JSON.parse(localStorage.getItem("chessnova-stats")||"null");
    if(saved&&Number.isInteger(saved.games_played)&&Array.isArray(saved.recent_games))return saved;
  } catch(e) {}
  return {games_played:0,wins:0,losses:0,draws:0,peak_rating:chessPlayerRating,recent_games:[]};
})();
var chessPlayerColor = "w";
function chessStatsSaveLocal(){
  localStorage.setItem("chessnova-stats",JSON.stringify(chessStats));
}
function chessStatsLoad(data){
  if(!data||typeof data!=="object")return;
  var fields=["games_played","wins","losses","draws","peak_rating"];
  fields.forEach(function(k){if(Number.isInteger(data[k])&&data[k]>=0)chessStats[k]=data[k]});
  if(Array.isArray(data.recent_games))chessStats.recent_games=data.recent_games.slice(0,20);
  chessStatsSaveLocal();
}
function chessRecordGame(result,oldRating){
  var key=result===1?"wins":result===0?"losses":"draws";
  chessStats.games_played++;
  chessStats[key]++;
  chessStats.peak_rating=Math.max(chessStats.peak_rating||1200,chessPlayerRating);
  var bot=bots[(selectedBot===null?8:selectedBot)];
  chessStats.recent_games.unshift({
    result:result===1?"win":result===0?"loss":"draw",
    opponent:bot?bot[0]:"ChessNova Bot",
    date:new Date().toISOString(),
    rating:chessPlayerRating,
    change:chessPlayerRating-oldRating
  });
  chessStats.recent_games=chessStats.recent_games.slice(0,20);
  chessStatsSaveLocal();
}
var chessLastMove = null;
var chessGameId = 0;
var chessLocalMode=false;
var chessLocalAutoRotate=true;
var chessLocalNames={w:'Player 1',b:'Player 2'};

function chessEnsureGame() {
  if (typeof Chess === "undefined") return false;
  if (!chessGame) chessGame = new Chess();
  return true;
}
function chessSquareName(r,c){return "abcdefgh"[c]+(8-r)}
function chessPieceHTML(piece) {
  if (!piece) return "";
  return chessPieceVisual(piece.color==="w"?piece.type.toUpperCase():piece.type, piece.color==="w"?"white":"black");
}
function chessLegalFor(square) {
  return chessGame ? chessGame.moves({square:square,verbose:true}) : [];
}
function chessIsTerminal() {
  return !!chessResult || (chessGame && chessGame.game_over());
}
function chessStatusText() {
  if (chessResult) return chessResult;
  if (!chessGame) return "Loading chess engine…";
  if (chessGame.in_checkmate()) return "Checkmate — "+(chessGame.turn()==="w"?"Black":"White")+" wins.";
  if (chessGame.in_stalemate()) return "Draw by stalemate.";
  if (chessGame.insufficient_material()) return "Draw by insufficient material.";
  if (chessGame.in_threefold_repetition()) return "Draw by threefold repetition.";
  if (chessGame.in_draw()) return "Draw — 50-move rule or repetition.";
  return (chessGame.turn()==="w"?"White":"Black")+" to move"+(chessGame.in_check()?" · Check":"");
}
function chessBoardMarkup() {
  if (!chessEnsureGame()) return '<div class="card">The chess rules library could not load. Check your internet connection and reload.</div>';
  var board=chessGame.board(), legal=chessSelected?chessLegalFor(chessSelected):[], targets=legal.map(m=>m.to);
  var hist=chessGame.history({verbose:true}), last=hist.length?hist[hist.length-1]:null, flipped=chessLocalMode&&chessLocalAutoRotate&&chessGame.turn()==="b", out='<div class="board chess-live-board'+(flipped?' local-board-flipped':'')+'" id="main-board" style="transition:none">';
  for(var r=0;r<8;r++) for(var c=0;c<8;c++) {
    var br=flipped?7-r:r, bc=flipped?7-c:c;
    var sq=chessSquareName(br,bc), piece=board[br][bc], lightSquare=(br+bc)%2===0;
    var cls="sq "+(lightSquare?"light":"dark");
    if(last&&(last.from===sq||last.to===sq))cls+=" last";
    if(chessSelected===sq)cls+=" selected";
    if(targets.indexOf(sq)>=0)cls+=" legal"+(piece?" occupied":"");
    if(piece&&piece.type==="k"&&piece.color===chessGame.turn()&&chessGame.in_check())cls+=" check";
    var visual=chessPieceHTML(piece);
    out+='<div class="'+cls+'" data-square="'+sq+'" onclick="tapSquare(\''+sq+'\')">'+visual+((!flipped&&c===0)||(flipped&&c===7)?'<span class="chess-rank">'+(8-br)+'</span>':'')+((!flipped&&r===7)||(flipped&&r===0)?'<span class="chess-file">'+ "abcdefgh"[bc] +'</span>':'')+'</div>';
  }
  return out+'</div>';
}
function chessMoveList() {
  if(!chessGame)return "";
  var h=chessGame.history({verbose:true}), rows="";
  for(var i=0;i<h.length;i+=2) {
    var white=h[i], black=h[i+1];
    rows+='<span>'+(Math.floor(i/2)+1)+'.</span><span class="'+(i===h.length-1?'current':'')+'">'+white.san+'</span><span class="'+(i+1===h.length-1?'current':'')+'">'+(black?black.san:"")+'</span>';
  }
  return rows||'<span class="muted" style="grid-column:1/-1;padding:12px">No moves yet — White to move.</span>';
}
function chessCaptured(color) {
  if(!chessGame)return "";
  var h=chessGame.history({verbose:true}), pieces=[];
  h.forEach(function(m){if(m.captured && m.color!==color)pieces.push(m.captured)});
  return pieces.map(function(p){return chessPieceVisual(p,color==="w"?"white":"black")}).join("");
}
function chessEvaluation() {
  if(!chessGame)return "—";
  var score=chessEvaluate(chessGame);
  return (score>0?"+":"")+ (score/100).toFixed(1);
}
function gamePage() {
  if(chessLocalMode)return localGamePage();
  if(!chessEnsureGame()) return pageHead("CHESS ENGINE","Unable to load chess rules","Reload this page after checking your connection.")+'<div class="card">ChessNova needs the chess.js rules library to load before a game can start.</div>';
  var b=bots[(selectedBot===null?8:selectedBot)], hist=chessGame.history({verbose:true}), terminal=chessIsTerminal();
  var status=chessStatusText(), turn=chessGame.turn();
  var opponent=chessPlayerColor==="w"?"Black":"White";
  return pageHead("LIVE GAME · PLAYABLE","You vs. "+b[0]+".","Every move is validated by the chess rules engine, including castling, en passant, and promotion.")+
  '<div class="game-layout"><div class="board-wrap">'+
  '<div class="player-line"><div class="player-meta"><div class="avatar">'+b[3]+'</div><div><strong>'+b[0]+' <span class="muted">· '+b[1]+'</span></strong><small>ChessNova bot · '+b[2]+'</small></div></div><div class="clock">'+selectedTime+'</div></div>'+
  chessBoardMarkup()+
  '<div class="board-foot"><span>'+status+'</span><span>'+boardSkin+' · '+(chessGame.turn()==="w"?"White":"Black")+" to move"+'</span></div>'+
  '<div class="player-line" style="margin-top:12px"><div class="player-meta"><div class="avatar">🐱</div><div><strong>'+(typeof accountDisplayName==='function'?accountDisplayName():'Guest player')+' <span class="muted">· '+chessPlayerRating+'</span></strong><small>You · Playing as White</small></div></div><div class="clock">'+hist.length+' ply</div></div></div>'+
  '<div class="game-panel"><div class="card"><div class="card-title"><h3>Position evaluation</h3><span class="muted" style="font-size:10px">Material estimate</span></div><div class="eval"><span style="width:'+Math.max(3,Math.min(97,50+Number(chessEvaluation())*5))+'%"></span></div><div style="display:flex;justify-content:space-between;margin-top:7px;font-size:10px;color:var(--muted)"><span>White '+chessEvaluation()+'</span><span>Bot · '+b[1]+' ELO</span></div></div>'+
  '<div class="card"><div class="card-title"><h3>Captured pieces</h3></div><div class="muted" style="font-size:10px">Bot lost</div><div class="captured">'+chessCaptured("w")+'</div><div class="muted" style="font-size:10px;margin-top:10px">You lost</div><div class="captured">'+chessCaptured("b")+'</div></div>'+
  '<div class="card moves-card"><div class="card-title"><h3>Move history</h3><span class="muted" style="font-size:10px">'+hist.length+' moves</span></div><div class="move-list" id="moves">'+chessMoveList()+'</div></div>'+
  '<div class="card"><div class="card-title"><h3>Game controls</h3></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
  '<button class="btn ghost small" onclick="chessOfferDraw()">½ Offer draw</button><button class="btn ghost small" onclick="chessUndo()">↶ Takeback</button>'+
  '<button class="btn ghost small" onclick="chessTogglePause()">'+(chessPaused?"▶ Resume":"Ⅱ Pause")+'</button><button class="btn ghost small" onclick="startGame(selectedTime)">↻ Restart</button>'+
  '<button class="btn ghost small" onclick="startGame(selectedTime)">＋ New game</button><button class="btn ghost small" onclick="go(&quot;customize&quot;)">✿ Board & pieces</button>'+
  '<button class="btn ghost small" onclick="chessCopyPGN()">Copy PGN</button><button class="btn ghost small" onclick="chessResign()">⚑ Resign</button></div></div>'+
  (chessBotThinking?'<div class="card" style="color:var(--accent2)">🐾 '+b[0]+' is thinking…</div>':'')+
  (terminal?'<div class="card"><strong>'+status+'</strong><p class="muted" style="font-size:11px">Game complete. Start a new game to play again.</p></div>':'')+
  '</div></div>';
}
function localGamePage(){
 var turn=chessGame.turn(),other=turn==="w"?"b":"w",hist=chessGame.history({verbose:true}),status=chessStatusText(),top=chessLocalNames[other],bottom=chessLocalNames[turn];
 return pageHead("PASS & PLAY · LOCAL","Face-to-face chess","Two players share one device. The board rotates to face the player whose turn it is.",'<button class="btn ghost" onclick="localGameSetup()">✎ Player names</button>')+
 '<div class="game-layout"><div class="board-wrap"><div class="player-line"><div class="player-meta"><div class="avatar">'+(other==="w"?"🤍":"🖤")+'</div><div><strong>'+accountEscapeHTML(top)+'</strong><small>Opponent · '+(other==="w"?"White":"Black")+'</small></div></div></div>'+
 chessBoardMarkup()+'<div class="board-foot"><span>'+(chessIsTerminal()?status:"Pass the device to "+accountEscapeHTML(bottom))+'</span><span>'+boardSkin+' · '+(turn==="w"?"White":"Black")+' to move</span></div>'+
 '<div class="player-line" style="margin-top:12px"><div class="player-meta"><div class="avatar">'+(turn==="w"?"🤍":"🖤")+'</div><div><strong>'+accountEscapeHTML(bottom)+'</strong><small>Your turn · '+(turn==="w"?"White":"Black")+'</small></div></div></div></div>'+
 '<div class="game-panel"><div class="card moves-card"><div class="card-title"><h3>Move history</h3><span class="muted">'+hist.length+' plies</span></div><div class="move-list">'+chessMoveList()+'</div></div>'+
 '<div class="card"><div class="card-title"><h3>Captured pieces</h3></div><div class="muted">White captured</div><div class="captured">'+chessCaptured("w")+'</div><div class="muted">Black captured</div><div class="captured">'+chessCaptured("b")+'</div></div>'+
 '<div class="card"><div class="card-title"><h3>Local game controls</h3></div><button class="btn ghost small" onclick="chessUndo()">↶ Undo</button> <button class="btn ghost small" onclick="localGameRestart()">↻ New game</button> <button class="btn ghost small" onclick="localGameSetup()">✎ Names</button> <button class="btn ghost small" onclick="localGameToggleRotate()">↻ Auto rotate: '+(chessLocalAutoRotate?"On":"Off")+'</button> <button class="btn ghost small" onclick="chessCopyPGN()">Copy PGN</button><p><button class="btn ghost small" onclick="localGameExit()">Exit local game</button></p></div>'+
 (chessIsTerminal()?'<div class="card"><strong>'+status+'</strong></div>':'')+'</div></div>';
}
function localGameToggleRotate(){chessLocalAutoRotate=!chessLocalAutoRotate;chessSelected=null;render();}
function localGameSetup(){var w=prompt("White player name:",chessLocalNames.w)||chessLocalNames.w;var b=prompt("Black player name:",chessLocalNames.b)||chessLocalNames.b;chessLocalNames={w:w.slice(0,24),b:b.slice(0,24)};render();}
function localGameRestart(){if(!confirm("Start a new local match?"))return;chessGame=new Chess();chessGameId++;chessSelected=null;selectedSquare=null;chessResult=null;chessRated=false;render();}
function localGameExit(){chessLocalMode=false;chessGameId++;chessGame=new Chess();chessSelected=null;chessResult=null;go("play");}
function startLocalGame(){if(!chessEnsureGame())return;chessLocalMode=true;chessLocalNames={w:"Player 1",b:"Player 2"};chessGame=new Chess();chessGameId++;chessSelected=null;selectedSquare=null;chessResult=null;chessPaused=false;chessRated=false;go("game");}

function startGame(t) {
  chessLocalMode=false;
  selectedTime=t||selectedTime;
  if(!chessEnsureGame()){toast("Chess rules library failed to load.");return}
  selectedSquare=null;chessSelected=null;chessBotThinking=false;chessPaused=false;chessResult=null;chessRated=false;
  chessGame=new Chess();chessGameId++;gameEnded=false;moveNo=1;go("game");
}
function tapSquare(square) {
  if(!chessGame||chessIsTerminal()||chessBotThinking||chessPaused||(!chessLocalMode&&chessGame.turn()!==chessPlayerColor))return;
  var piece=chessGame.get(square);
  if(chessSelected) {
    var candidates=chessLegalFor(chessSelected).filter(function(m){return m.to===square});
    if(candidates.length) {
      var promo=candidates.some(function(m){return !!m.promotion});
      if(promo){chessShowPromotion(chessSelected,square);return}
      chessPlay(chessSelected,square);return;
    }
  }
  if(piece&&piece.color===(chessLocalMode?chessGame.turn():chessPlayerColor)){chessSelected=square;selectedSquare=square;render();return}
  chessSelected=null;selectedSquare=null;render();
}
function chessShowPromotion(from,to) {
  var html='<div class="modal-back"><div class="modal"><div class="eyebrow">SPECIAL MOVE</div><h2>Promote your pawn</h2><p>Choose the piece your pawn becomes.</p><div class="promotion-options">';
  ["q","r","b","n"].forEach(function(p){html+='<button class="btn ghost" onclick="chessPlay(\''+from+'\',\''+to+'\',\''+p+'\')">'+({q:"♛ Queen",r:"♜ Rook",b:"♝ Bishop",n:"♞ Knight"}[p])+'</button>'});
  html+='<button class="btn ghost" onclick="document.getElementById(&quot;modal-root&quot;).innerHTML=&quot;&quot;">Cancel</button></div></div></div>';
  $("#modal-root").innerHTML=html;
}
function chessPlay(from,to,promotion) {
  if(!chessGame||chessIsTerminal())return;
  try {
    var move=chessGame.move({from:from,to:to,promotion:promotion||"q"});
    if(!move){toast("That move is not legal.");return}
    chessSelected=null;selectedSquare=null;$("#modal-root").innerHTML="";gameEnded=false;
    chessLastMove=move;render();
    if(chessGame.game_over()){chessFinish();return}
    if(chessLocalMode){render();return}
    chessBotThinking=true;render();
    var id=chessGameId;
    if(chessBotTimer!==null)window.clearTimeout(chessBotTimer);
    chessBotTimer=window.setTimeout(function(){chessBotTimer=null;if(id===chessGameId)chessBotMove()},1350);
  } catch(e){toast("Illegal move — try another square.")}
}
function chessPieceValue(type){return ({p:100,n:320,b:335,r:500,q:900,k:20000})[type]||0}
function chessEvaluate(game) {
  var board=game.board(), score=0;
  for(var r=0;r<8;r++)for(var c=0;c<8;c++){
    var p=board[r][c];if(!p)continue;
    var sign=p.color==="w"?1:-1, val=chessPieceValue(p.type);
    var advance=p.color==="w"?6-r:r-1, center=3.5-(Math.abs(3.5-c)+Math.abs(3.5-r))/2;
    if(p.type==="p")val+=advance*7+center*3;
    if(p.type==="n"||p.type==="b")val+=center*9;
    if(p.type==="q")val+=center*2;
    score+=sign*val;
  }
  return score;
}
function chessSearch(game,depth,alpha,beta,ply) {
  if(game.in_checkmate())return game.turn()==="w"?-100000+ply:100000-ply;
  if(game.in_draw()||game.in_stalemate()||game.insufficient_material())return 0;
  if(depth<=0)return chessEvaluate(game);
  var moves=game.moves({verbose:true});
  moves.sort(function(a,b){return ((b.captured?chessPieceValue(b.captured):0)-(a.captured?chessPieceValue(a.captured):0))+(a.promotion?700:0)-(b.promotion?700:0)});
  var maximizing=game.turn()==="w", best=maximizing?-Infinity:Infinity;
  for(var i=0;i<moves.length;i++){
    game.move({from:moves[i].from,to:moves[i].to,promotion:moves[i].promotion||"q"});
    var score=chessSearch(game,depth-1,alpha,beta,ply+1);game.undo();
    if(maximizing){best=Math.max(best,score);alpha=Math.max(alpha,best)}
    else{best=Math.min(best,score);beta=Math.min(beta,best)}
    if(beta<=alpha)break;
  }
  return best;
}
function chessHumanOpeningMove(moves,elo) {
  // A small, flexible opening repertoire: the bot should meet common ideas naturally,
  // not play a memorised single line every game.
  var h=chessGame.history(),line=null,acceptChance=elo>=2400?.72:elo>=1600?.78:.84;
  if(h.length===3&&h[0]==="e4"&&h[1]==="e5"&&h[2]==="f4"){
    if(Math.random()<acceptChance)line=[["e7","f4"]];
    else line=[["d7","d5"],["f8","c5"],["g8","f6"]];
  } else if(h.length===1&&h[0]==="e4"){
    line=[["e7","e5"],["c7","c5"],["e7","e6"],["c7","c6"]];
  } else if(h.length===3&&h[0]==="e4"&&h[1]==="e5"&&h[2]==="Nf3"){
    line=[["b8","c6"],["d7","d6"],["g8","f6"]];
  } else if(h.length===5&&h[0]==="e4"&&h[1]==="e5"&&h[2]==="Nf3"&&h[3]==="Nc6"&&h[4]==="Bc4"){
    line=[["f8","c5"],["g8","f6"],["f7","f5"]];
  }
  if(!line)return null;
  var options=line.map(function(pair){return moves.find(function(m){return m.from===pair[0]&&m.to===pair[1]})}).filter(Boolean);
  if(!options.length)return null;
  return options[Math.floor(Math.random()*options.length)];
}
function chessChooseBotMove() {
  var elo=Number(bots[(selectedBot===null?8:selectedBot)][1]), depth=elo>=2600?4:elo>=2000?3:elo>=1000?2:1;
  var moves=chessGame.moves({verbose:true}), scored=[];
  var openingMove=chessHumanOpeningMove(moves,elo);
  if(openingMove)return openingMove;
  moves.forEach(function(m){
    chessGame.move({from:m.from,to:m.to,promotion:m.promotion||"q"});
    var score=chessSearch(chessGame,depth-1,-Infinity,Infinity,0);chessGame.undo();
    scored.push({move:m,score:score});
  });
  scored.sort(function(a,b){return a.score-b.score});
  var mistake=elo<=800?.3:elo<=1200?.2:elo<=1800?.12:elo<=2400?.06:.025;
  var chosen=scored[0];
  // Human-like variety: choose among moves close to the best score, rather than
  // always selecting the same engine move. Weaker bots consider a wider band.
  var band=elo<=800?115:elo<=1200?75:elo<=1800?42:elo<=2400?22:10;
  var near=scored.filter(function(x){return x.score<=scored[0].score+band});
  if(near.length>1){
    var weights=near.map(function(x,i){return 1/(1+i*.85)}),total=weights.reduce(function(a,b){return a+b},0),pick=Math.random()*total;
    for(var n=0;n<near.length;n++){pick-=weights[n];if(pick<=0){chosen=near[n];break;}}
  }
  if(Math.random()<mistake&&scored.length>1)chosen=scored[Math.min(scored.length-1,Math.floor(Math.random()*Math.min(5,scored.length)))];
  return chosen&&chosen.move;
}
function chessBotMove() {
  if(!chessGame||chessGame.game_over()||chessPaused){chessBotThinking=false;render();return}
  var move=chessChooseBotMove();
  if(move)chessGame.move({from:move.from,to:move.to,promotion:move.promotion||"q"});
  chessBotThinking=false;chessSelected=null;selectedSquare=null;render();
  if(chessGame.game_over())chessFinish();
}
function chessApplyRating(result) {
  if(chessRated)return "";
  chessRated=true;
  var elo=Number(bots[(selectedBot===null?8:selectedBot)][1]), opponentRD=80, q=Math.LN10/400;
  var g=1/Math.sqrt(1+3*q*q*opponentRD*opponentRD/(Math.PI*Math.PI));
  var expected=1/(1+Math.pow(10,-g*(chessPlayerRating-elo)/400));
  var variance=1/(q*q*g*g*expected*(1-expected));
  var oldRating=chessPlayerRating, oldRD=chessPlayerRD;
  var newRD=Math.sqrt(1/(1/(oldRD*oldRD)+1/variance));
  var raw=q/(1/(oldRD*oldRD)+1/variance)*g*(result-expected);
  var delta=Math.round(raw*1.4);
  if(result===1)delta=Math.max(12,delta);
  else if(result===0.5)delta=Math.max(8,delta);
  chessPlayerRating=Math.max(100,oldRating+delta);
  chessPlayerRD=Math.max(45,Math.round(newRD));
  localStorage.setItem("chessnova-rating",String(chessPlayerRating));
  localStorage.setItem("chessnova-rd",String(chessPlayerRD));
  chessRecordGame(result,oldRating);
  if(typeof accountSaveRating==="function")accountSaveRating();
  if(typeof accountPaint==="function")accountPaint();
  var actualDelta=chessPlayerRating-oldRating;
  return " Rating "+(actualDelta>=0?"+":"")+actualDelta+" · New rating "+chessPlayerRating+".";
}
function chessResetGameStats(){
  if(!window.confirm("Reset your win rate and game record? This clears games played, wins, losses, draws, and recent match history. Your rating points and peak rating will stay unchanged."))return;
  chessStats.games_played=0;
  chessStats.wins=0;
  chessStats.losses=0;
  chessStats.draws=0;
  chessStats.recent_games=[];
  chessStatsSaveLocal();
  if(typeof accountSaveRating==="function")accountSaveRating();
  if(typeof accountPaint==="function")accountPaint();
  toast("Win rate and game statistics reset. Rating points preserved.");
  render();
}
function chessResetRatingPoints(){
  if(!window.confirm("Reset your rating points to 1,200? Your games and puzzle history will stay saved."))return;
  chessPlayerRating=1200;chessPlayerRD=350;
  localStorage.setItem("chessnova-rating","1200");
  localStorage.setItem("chessnova-rd","350");
  chessStats.peak_rating=1200;
  chessStatsSaveLocal();
  if(typeof accountSaveRating==="function")accountSaveRating();
  if(typeof accountPaint==="function")accountPaint();
  toast("Rating points reset to 1,200. Game history preserved.");
  render();
}
function chessShowEndEffect(kind,detail) {
  var data={
    win:{emoji:"🏆",title:"Checkmate!",subtitle:"A brilliant finish. The café is cheering for you!",eyebrow:"VICTORY",particles:["✨","🐾","⭐","🎉","♟"]},
    loss:{emoji:"💔",title:"Defeat",subtitle:"Every game is a lesson. Take a breath and come back stronger.",eyebrow:"MATCH COMPLETE",particles:["🍂","💫","🐾"]},
    draw:{emoji:"🤝",title:"It's a draw!",subtitle:"A hard-fought game — neither side could break through.",eyebrow:"DRAW",particles:["✨","🤍","🐾","⭐"]},
    stalemate:{emoji:"🕊️",title:"Stalemate",subtitle:"No legal moves, but the king isn't in check. The game is drawn.",eyebrow:"DRAW BY STALEMATE",particles:["🕊️","✨","🐾"]},
    resign:{emoji:"🏳️",title:"You resigned",subtitle:"The game is over. There is always another match to play.",eyebrow:"RESIGNATION",particles:["🍂","🐾","💫"]}
  }[kind]||{emoji:"♟️",title:"Game over",subtitle:"Thanks for playing ChessNova.",eyebrow:"MATCH COMPLETE",particles:["✨","🐾"]};
  var bits="";
  for(var i=0;i<28;i++){
    var left=Math.round((i*37+13)%100),delay=((i*17)%18)/10,duration=2.4+((i*11)%18)/10;
    var symbol=data.particles[i%data.particles.length];
    bits+='<span class="cn-end-particle" style="left:'+left+'%;animation-delay:'+delay+'s;animation-duration:'+duration+'s">'+symbol+'</span>';
  }
  var root=document.getElementById("modal-root");
  if(!root)return;
  root.innerHTML='<style>@keyframes cn-end-rise{0%{transform:translateY(35px) rotate(-15deg) scale(.5);opacity:0}15%{opacity:1}100%{transform:translateY(-340px) rotate(25deg) scale(1.15);opacity:0}}@keyframes cn-end-pop{0%{transform:translateY(24px) scale(.82);opacity:0}65%{transform:translateY(-4px) scale(1.035);opacity:1}100%{transform:translateY(0) scale(1);opacity:1}}@keyframes cn-end-glow{0%,100%{box-shadow:0 0 0 0 #e7b76b00}50%{box-shadow:0 0 42px 8px #e7b76b55}}.cn-end-stage{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2}.cn-end-particle{position:absolute;bottom:-36px;font-size:22px;animation:cn-end-rise 3s ease-in infinite;filter:drop-shadow(0 3px 5px #0002)}.cn-end-card{position:relative;z-index:3;text-align:center;max-width:420px;width:calc(100% - 34px);padding:30px 26px;border:1px solid #e8cfc3;border-radius:24px;background:linear-gradient(145deg,#fffaf4,#f9e8df);color:#503c34;box-shadow:0 22px 80px #24150f55;animation:cn-end-pop .55s cubic-bezier(.2,.8,.2,1) both}.cn-end-icon{font-size:58px;line-height:1.25;animation:cn-end-glow 2.4s ease-in-out infinite;border-radius:50%;width:92px;height:92px;display:grid;place-items:center;margin:5px auto 16px}.cn-end-card h2{font:800 30px Manrope,sans-serif;margin:5px 0 9px}.cn-end-card p{color:#927b70;line-height:1.65;margin:0 auto 20px}.cn-end-card .eyebrow{letter-spacing:2px;font-size:10px;font-weight:800;color:#b07868}.cn-end-actions{display:flex;gap:9px;justify-content:center;flex-wrap:wrap}.cn-end-actions button{border:0;border-radius:12px;padding:11px 17px;font-weight:700;background:#795548;color:white}.cn-end-actions button.secondary{background:#f0ddd3;color:#694d43}</style><div class="modal-back" style="z-index:1000;display:flex;align-items:center;justify-content:center;padding:18px"><div class="cn-end-stage">'+bits+'</div><section class="cn-end-card" role="dialog" aria-modal="true"><div class="eyebrow">'+data.eyebrow+'</div><div class="cn-end-icon">'+data.emoji+'</div><h2>'+data.title+'</h2><p>'+data.subtitle+(detail?' '+detail:'')+'</p><div class="cn-end-actions"><button onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">View board</button><button class="secondary" onclick="document.getElementById(\'modal-root\').innerHTML=\'\';startGame(selectedTime)">Play again</button></div></section></div>';
}
function chessFinish() {
  chessBotThinking=false;
  var isMate=chessGame.in_checkmate(),isStale=chessGame.in_stalemate(),isDraw=chessGame.in_draw();
  if(chessLocalMode){
    chessResult=chessStatusText();render();
    if(isMate){var winner=chessGame.turn()==="w"?"b":"w";chessShowEndEffect("win",chessLocalNames[winner]+" wins by checkmate.");}
    else if(isStale)chessShowEndEffect("stalemate");
    else if(isDraw)chessShowEndEffect("draw");
    return;
  }
  var result=isMate?(chessGame.turn()==="w"?0:1):.5;
  chessResult=chessStatusText()+chessApplyRating(result);
  render();
  if(isMate)chessShowEndEffect(result===1?"win":"loss");
  else if(isStale)chessShowEndEffect("stalemate");
  else if(isDraw)chessShowEndEffect("draw");
}
function chessUndo() {
  if(!chessGame)return;
  if(chessBotTimer!==null){window.clearTimeout(chessBotTimer);chessBotTimer=null;}
  chessBotThinking=false;
  var plies=chessLocalMode?1:2, undone=0;
  while(undone<plies&&chessGame.history().length){chessGame.undo();undone++;}
  if(!undone){render();return;}
  chessResult=null;chessRated=false;chessSelected=null;selectedSquare=null;gameEnded=false;
  render();
}
function chessTogglePause(){chessPaused=!chessPaused;if(chessPaused&&chessBotTimer!==null){window.clearTimeout(chessBotTimer);chessBotTimer=null;chessBotThinking=false;}render();if(!chessPaused&&chessGame&&!chessGame.game_over()&&chessGame.turn()!==chessPlayerColor&&!chessBotThinking){chessBotThinking=true;render();var id=chessGameId;if(chessBotTimer!==null)window.clearTimeout(chessBotTimer);chessBotTimer=window.setTimeout(function(){chessBotTimer=null;if(id===chessGameId)chessBotMove()},900)}}
function chessOfferDraw(){if(!chessGame||chessIsTerminal())return;var score=chessEvaluate(chessGame);if(Math.abs(score)<=110){chessResult="Draw agreed."+chessApplyRating(.5);render();chessShowEndEffect("draw","Both sides agreed to a draw.")}else toast("The bot declines the draw offer.")}
function chessResign(){if(!chessGame||chessIsTerminal())return;chessResult="You resigned — "+bots[(selectedBot===null?8:selectedBot)][0]+" wins."+chessApplyRating(0);chessBotThinking=false;render();chessShowEndEffect("resign")}
function chessCopyPGN(){if(!chessGame)return;var p=chessGame.pgn();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(p).then(function(){toast("PGN copied.")}).catch(function(){toast("Could not copy PGN.")});else toast("Clipboard is unavailable in this browser.")}