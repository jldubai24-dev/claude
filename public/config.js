/* Every number that shapes the game lives here */
window.CFG={
 link:location.origin+location.pathname, // added to the text the Brag button copies
 startIncome:1,
 // cost: first price · grow: price rise per level · add: linear gain · mul: compound gain per level
 upgrades:[
  {id:'bed',cost:8,grow:1.31,add:.7,mul:1.024},
  {id:'room',cost:35,grow:1.33,add:.04,mul:1.024},
  {id:'food',cost:120,grow:1.34,add:.04,mul:1.024},
  {id:'robot',cost:420,grow:1.35,add:.04,mul:1.024}],
 themeBonus:1.5,          // income multiplier for each new theme
 upgradeXp:.1,            // share of an upgrade's price that also counts as XP
 roadmap:[[1,1],[10,100],[25,1e3],[50,1e4],[100,1e5],[250,1e6],[500,1e7],[750,1e8],[900,1e9],[1000,1e10]],
 levelSeconds:l=>6+2.6*Math.pow(l,.8),
 maxLevel:1000,
 offlineHours:8,offlineMinSeconds:60,autoBuyRobotLevel:5,
 // time without touching → title and bonus
 lazy:[[0,0],[15,.05],[60,.1],[300,.2],[1800,.3],[7200,.4],[28800,.5]],
 // dreams: seconds between them (first ones come fast) · visitors: stay this long, pay this many seconds of income
 fun:{dreamGap:[25,70,120,180,240,300,420],dreamMax:5,firstVisit:45,visitGap:100,visitStay:9,visitPay:30,pokePay:8},
 pile:{max:210,rainMin:1.1,rainMax:9},
 /* To add a picture: put the files beside this one and name them here. A theme with no picture keeps the newest one before it.
    nose: where the snore bubble grows · zzz: where the z's start · both as shares of the hero picture */
 themes:[
  {lv:1,bg:'room-1.jpg',hero:'hero-1.webp',nose:[.435,.285],zzz:[.60,.16]},
  {lv:10,bg:'room-10.jpg',hero:'hero-10.webp',nose:[.445,.265],zzz:[.58,.14]},
  {lv:50,bg:'room-50.jpg',hero:'hero-50.webp',nose:[.445,.33],zzz:[.66,.18]},
  {lv:100,bg:'room-100.jpg',hero:'hero-100.webp',nose:[.45,.255],zzz:[.62,.10]},
  {lv:500,bg:'room-500.jpg',hero:'hero-500.webp',nose:[.45,.255],zzz:[.62,.12]},
  {lv:700,bg:'room-700.jpg',hero:'hero-700.webp',nose:[.45,.225],zzz:[.60,.10]},
  {lv:850,bg:'room-sky.jpg',hero:'hero-850.webp',nose:[.46,.255],zzz:[.60,.12]},
  {lv:1000,bg:'room-1000.jpg',hero:'hero-1000.webp',nose:[.485,.31],zzz:[.62,.16]}]
};
