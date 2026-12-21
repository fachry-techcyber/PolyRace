
const $=i=>document.getElementById(i),cv=$('c'),mm=$('mm'),mc=mm.getContext('2d');
let MID='monza';try{MID=JSON.parse(localStorage.getItem('prc')||'{}').map||'monza'}catch(_){}
const TW=/^mod_/.test(MID)?56:MID==='daytona'?52:(MID==='hill1'||MID==='hill2'||MID==='mtn')?58:66,VM=155,PS=9,NMAX=99;   // road course Daytona: aspal lebih sempit agar infield tidak saling tumpang tindih
const FUEL=10;let FLAPS=20;   // tangki 10 L, habis setelah 20 lap (berlaku juga untuk AI)
const TR=[{n:"Soft",s:"S",l:6,g:1.07,c:"#e8453c"},{n:"Medium",s:"M",l:13,g:1,c:"#f1c40f"},{n:"Hard",s:"H",l:17,g:.94,c:"#e6e6e6"},{n:"Inter",s:"I",l:12,g:.97,c:"#2ecc71"},{n:"Wet",s:"W",l:13,g:.95,c:"#3b9dff"}];
// ===== cuaca: 2 siklus hujan per balapan (ringan & deras, urutan acak). R = intensitas hujan, wt = basahnya trek (lebih lambat naik/kering) =====
const WX={R:0,wt:0,pl:[],F:0,S:0},WXT={c:[0,0,0],r1:[.5,0,0],r2:[1,0,0],f:[0,1,0],r1f:[.5,1,0],r2f:[1,1,0],s:[1,0,1],sf:[1,1,1]};   // [hujan R, kabut F, badai petir S]
function wxInit(){const W=[['r1',24],['r2',18],['f',14],['r1f',12],['r2f',10],['s',12],['sf',8]],
    pk=ex=>{const L=W.filter(w=>w[0]!==ex),tt=L.reduce((a,w)=>a+w[1],0);let r=Math.random()*tt;for(const w of L){r-=w[1];if(r<=0)return w[0]}return L[0][0]},
    sel=(!CAR.on&&(!MP.on||MP.host)&&opt.wx&&opt.wx!=='a')?opt.wx:null;
  if(sel&&WXT[sel]){const v=WXT[sel];WX.pl=[[25,1e9,v[0],v[1],v[2]]]}   // cuaca dipilih: mulai pelan setelah ~25 dtk
  else{const pl=[];let t=45+Math.random()*100,last='';for(let k=0;k<36&&t<30000;k++){const ty=pk(last),v=WXT[ty],d=75+Math.random()*190;pl.push([+t.toFixed(1),+(t+d).toFixed(1),v[0],v[1],v[2]]);last=ty;t+=d+35+Math.random()*190}WX.pl=pl}   // jadwal acak: cuaca datang & pergi bergantian dengan jeda cerah
  WX.R=0;WX.wt=0;WX.F=0;WX.S=0;WX.t=0}
function wxStep(dt){WX.t=(WX.t||0)+dt;const p=WX.t;let tg=0,tf=0,ts=0;for(const c of WX.pl)if(p>=c[0]&&p<c[1]){tg=c[2];tf=c[3]||0;ts=c[4]||0}
  WX.R+=(tg-WX.R)*Math.min(1,dt*.035);WX.F+=(tf-WX.F)*Math.min(1,dt*.022);WX.S=ts;WX.wt+=(WX.R-WX.wt)*Math.min(1,dt*(WX.R>WX.wt?.1:.025))}
const wxL=()=>Math.max(WX.wt,WX.R*.9),wxCat=w=>w>=.68?4:w>=.2?3:0,
  wxWrong=t=>{const w=wxL(),n=wxCat(w);return n===4?t!==4:n===3?t<3:(w<.1&&t>=3)},
  wetG=(t,w)=>{const h=1-.06*Math.max(0,(w-.5)*2);return h*(t<3?1-.3*Math.min(1,w/.5)-.25*Math.max(0,(w-.5)*2):t===3?(w<.5?.86+.14*(w/.5):1-.18*(w-.5)*2):(w<.5?.72+.18*(w/.5):.9+.08*(w-.5)*2))},
  wearK=(t,w)=>t===3?1+1.2*Math.max(0,1-w/.4):t===4?1+2*Math.max(0,1-w/.7):1,
  wxLbl=()=>{const r=WX.R>=.72?2:WX.R>=.2?1:0,f=WX.F>=.35,s=WX.S&&WX.R>=.55;return s?(f?'⛈ Badai + kabut':'⛈ Hujan badai'):r===2?(f?'🌧 Hujan deras + kabut':'🌧 Hujan deras'):r===1?(f?'🌦 Hujan ringan + kabut':'🌦 Hujan ringan'):f?'🌫 Kabut':WX.wt>.15?'☁ Trek basah':'☀ Cerah'},
  wxHud=()=>{const n=wxCat(wxL()),h=wxWrong(pl.tire)?'<br><b style="color:#fa0">⚠ Ganti ban '+(n===4?'WET':n===3?'INTER':'SLICK')+'</b>':'';return wxLbl()+h};
const pit={on:0,tm:0,t:-1,f:0,r:0};
let LAPS=3,NAI=22;const CAR={on:0,ses:'',t:0,dur:0,pb:0,gs:-1,gp:0,pick:0,nai:0,tm:0,sr:{},done:[],log:[],pts:0,stage:0},ENDU={on:0,T:1440,lt:230},sg=c=>opt.cls!=='wec'||(c.lp?5:c.k)===(pl.lp?5:pl.k),fmtT=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function aiDone(c){if(!ENDU.on)return c.p>=LAPS*N;const L=Math.floor(c.p/N),w=c.lp!==undefined&&L>c.lp&&pl.tot>=ENDU.T;c.lp=L;return w}
// layout asli Monza, ditelusuri dari peta (arah searah jarum jam, start di main straight menuju T1)
const P_MONZA=[[340,278],[300,278],[255,278],[215,278],[195,277],[187,273],[183,267],[172,268],[152,274],[128,274],[104,268],[84,255],[67,235],[57,212],[53,192],[53,177],[60,167],[60,152],[42,136],[26,116],[21,98],[28,84],[50,79],[76,77],[91,90],[112,115],[137,145],[163,174],[188,202],[204,219],[219,224],[232,219],[241,226],[246,236],[262,239],[300,239],[350,239],[395,239],[420,240],[432,250],[431,263],[418,274],[395,280],[370,281]].map(p=>[p[0]*7,p[1]*7]);
// Eifel Ring: trek fiktif panjang dan berkelok ala Nordschleife (naik-turun ada di profil tinggi H)
const P_EIFEL=[[210,296],[260,282],[295,260],[320,232],[330,200],[318,175],[335,150],[322,122],[340,95],[330,62],[300,40],[255,32],[225,48],[215,72],[235,95],[265,105],[275,130],[260,160],[235,178],[205,170],[180,150],[150,125],[120,100],[85,90],[55,105],[40,135],[55,165],[85,180],[110,200],[120,230],[100,255],[70,270],[60,300],[140,300]].map(p=>[p[0]*7,p[1]*7]);
// Sunset Bay: trek pantai mengalir, lebar dan cepat
const P_BAY=[[160,270],[220,270],[280,270],[340,266],[385,250],[405,222],[400,190],[375,168],[340,160],[320,140],[335,115],[370,100],[395,75],[385,45],[350,30],[310,38],[285,62],[255,80],[225,70],[205,45],[170,30],[130,40],[105,65],[110,95],[140,112],[165,135],[150,160],[115,172],[80,190],[60,215],[65,245],[100,270]].map(p=>[p[0]*7,p[1]*7]);
// Alpine Rush: trek gunung, hairpin sempit dan naik-turun
const P_ALP=[[150,285],[210,285],[270,285],[330,282],[375,262],[392,228],[370,200],[330,190],[300,170],[320,145],[365,135],[395,110],[385,75],[350,55],[310,70],[290,100],[260,115],[225,100],[215,70],[235,40],[200,22],[150,28],[110,50],[100,85],[125,110],[165,120],[185,145],[160,170],[120,175],[85,195],[70,230],[85,262],[115,280]].map(p=>[p[0]*7,p[1]*7]);
// Grand Endurance (22 km) dan Sprint Ridge (12 km): layout dibuat dengan straight start/finish panjang
const P_GRAND=[[1011.2,300.0],[1037.8,300.4],[1064.3,301.6],[1090.8,303.6],[1116.9,306.4],[1142.8,310.0],[1168.3,314.3],[1192.6,320.7],[1214.8,329.6],[1233.6,341.5],[1248.8,355.9],[1262.8,369.8],[1278.1,381.5],[1292.2,393.1],[1298.9,409.0],[1296.6,428.7],[1290.6,448.2],[1293.1,461.7],[1316.0,465.6],[1361.1,462.3],[1416.7,458.3],[1463.4,460.5],[1485.5,471.6],[1481.3,489.3],[1466.3,508.0],[1465.5,523.2],[1499.2,533.5],[1571.3,542.2],[1666.2,553.7],[1757.0,570.9],[1818.4,593.3],[1839.9,618.5],[1827.4,642.9],[1798.0,665.3],[1768.2,686.2],[1745.3,706.8],[1725.4,727.2],[1698.2,745.6],[1655.4,758.8],[1595.1,765.0],[1523.5,764.0],[1449.8,757.7],[1383.0,749.3],[1328.0,741.3],[1286.8,736.5],[1259.7,736.8],[1246.5,744.1],[1245.5,760.3],[1252.9,785.3],[1262.4,816.5],[1266.6,848.6],[1260.1,875.2],[1241.3,891.5],[1212.2,895.6],[1177.6,888.9],[1141.8,874.5],[1107.7,855.2],[1077.1,833.3],[1050.8,811.1],[1029.3,792.5],[1011.2,782.8],[993.7,787.0],[972.5,805.4],[945.5,832.7],[913.8,857.7],[883.3,868.9],[861.0,860.2],[850.8,834.4],[849.6,802.8],[847.7,778.5],[834.7,769.7],[806.7,775.0],[769.7,785.2],[737.2,788.6],[721.2,779.1],[723.5,759.4],[731.3,738.8],[723.9,727.6],[684.2,730.4],[610.3,743.6],[519.2,757.3],[438.3,761.8],[391.7,752.6],[386.5,731.8],[409.9,706.1],[436.7,682.2],[443.5,663.0],[421.3,647.3],[378.6,631.7],[334.0,613.8],[305.1,593.3],[300.0,571.9],[314.9,551.2],[341.1,532.1],[371.3,514.8],[404.0,499.5],[441.9,486.6],[485.3,476.9],[529.4,469.6],[565.1,462.2],[585.0,451.4],[588.5,435.0],[584.2,414.4],[585.1,394.2],[601.3,380.4],[634.3,375.9],[676.6,379.0],[714.9,382.2],[739.8,377.9],[754.3,365.2],[767.1,349.4],[783.8,335.8],[805.1,326.4],[829.1,319.6],[854.1,314.3],[879.5,310.0],[905.5,306.4],[931.7,303.6],[958.0,301.6],[984.6,300.4]].map(p=>[p[0]*7,p[1]*7]);
const P_SPR=[[674.1,300.0],[704.1,300.9],[733.8,303.4],[763.0,307.6],[791.8,313.2],[818.6,321.8],[837.0,339.3],[849.4,359.4],[874.0,367.2],[925.4,360.0],[985.4,354.8],[1021.7,366.8],[1016.8,395.5],[994.4,425.8],[991.7,447.4],[1006.7,464.8],[1001.2,484.9],[961.4,505.0],[924.6,520.4],[925.9,535.0],[945.9,552.8],[945.9,569.5],[930.3,583.0],[935.4,602.9],[963.4,635.0],[973.1,665.2],[942.4,676.9],[900.4,678.4],[879.1,693.1],[868.4,720.7],[840.9,734.1],[796.6,721.2],[757.1,704.9],[729.9,709.3],[704.3,727.0],[674.1,734.1],[644.2,725.6],[616.6,715.6],[587.9,712.5],[556.6,713.0],[523.0,713.4],[488.3,711.8],[462.2,699.4],[458.2,671.0],[467.5,639.3],[454.1,625.1],[399.6,628.8],[337.9,628.7],[318.3,610.2],[339.0,582.7],[350.2,560.4],[326.5,543.2],[300.0,524.0],[309.7,502.8],[345.5,484.8],[368.2,468.6],[365.4,449.2],[362.0,428.0],[381.9,412.9],[421.2,406.7],[460.2,404.3],[485.5,398.1],[494.6,382.0],[495.0,355.9],[506.2,333.8],[529.6,321.7],[556.8,313.7],[585.3,307.6],[614.5,303.4],[644.3,300.9]].map(p=>[p[0]*7,p[1]*7]);
const P_LEMANS=[[6908.9,314.5],[6952.7,317.4],[6996.3,322.0],[7039.7,327.7],[7083.0,334.9],[7125.4,346.0],[7165.8,362.9],[7203.9,384.5],[7240.7,408.3],[7276.0,434.2],[7304.3,467.4],[7316.9,509.2],[7324.1,552.4],[7333.8,595.1],[7357.0,631.8],[7391.8,658.0],[7434.1,668.8],[7475.1,683.4],[7504.6,715.2],[7524.5,754.3],[7543.1,794.0],[7566.8,830.7],[7601.4,857.2],[7641.4,875.1],[7679.4,897.0],[7714.2,923.6],[7744.3,955.3],[7768.5,991.8],[7785.8,1032.0],[7795.4,1074.7],[7797.1,1118.4],[7792.1,1161.9],[7784.1,1205.0],[7785.1,1248.7],[7798.4,1290.3],[7822.5,1326.7],[7857.0,1353.4],[7898.4,1367.3],[7942.0,1371.3],[7985.8,1370.6],[8028.8,1378.0],[8065.0,1402.3],[8095.3,1433.9],[8124.0,1467.1],[8151.0,1501.6],[8173.6,1539.1],[8194.5,1577.7],[8214.7,1616.5],[8234.8,1655.5],[8254.6,1694.6],[8274.0,1733.9],[8291.8,1773.9],[8295.3,1817.2],[8279.9,1857.9],[8256.9,1895.3],[8233.0,1932.0],[8208.6,1968.4],[8184.2,2004.8],[8157.2,2039.3],[8126.1,2070.2],[8090.7,2095.9],[8054.6,2120.8],[8018.2,2145.2],[7981.7,2169.5],[7945.4,2194.0],[7909.1,2218.7],[7872.9,2243.4],[7837.0,2268.5],[7800.9,2293.4],[7764.7,2318.1],[7728.5,2342.9],[7692.3,2367.6],[7656.1,2392.3],[7619.8,2416.9],[7583.2,2440.9],[7543.9,2460.3],[7503.2,2476.7],[7462.4,2492.6],[7421.4,2508.1],[7380.3,2523.3],[7339.2,2538.5],[7298.0,2553.5],[7256.7,2568.1],[7215.4,2582.9],[7174.1,2597.7],[7132.8,2612.4],[7091.6,2627.3],[7050.4,2642.2],[7009.1,2657.1],[6967.9,2672.0],[6926.7,2687.0],[6885.4,2701.7],[6844.1,2716.4],[6802.8,2731.1],[6761.6,2745.9],[6720.4,2760.9],[6679.3,2776.1],[6638.2,2791.3],[6597.1,2806.7],[6555.9,2821.7],[6514.7,2836.5],[6473.4,2851.2],[6432.1,2865.9],[6390.9,2880.9],[6349.7,2896.0],[6308.6,2911.1],[6267.4,2926.2],[6226.3,2941.5],[6185.2,2956.6],[6143.9,2971.4],[6102.8,2986.5],[6061.5,3001.4],[6020.3,3016.3],[5979.1,3031.2],[5937.9,3046.2],[5896.7,3061.2],[5855.6,3076.3],[5814.4,3091.3],[5773.2,3106.3],[5732.0,3121.3],[5690.8,3136.3],[5649.7,3151.4],[5608.4,3166.3],[5566.4,3178.7],[5523.0,3178.4],[5482.6,3161.4],[5440.3,3150.8],[5397.1,3155.9],[5359.3,3177.6],[5332.9,3212.3],[5308.3,3248.5],[5275.6,3277.4],[5236.2,3296.5],[5195.3,3312.1],[5154.3,3327.7],[5113.1,3342.6],[5071.9,3357.7],[5030.7,3372.6],[4989.5,3387.5],[4948.3,3402.6],[4907.2,3417.9],[4866.1,3433.0],[4825.0,3448.3],[4783.9,3463.6],[4742.9,3478.9],[4701.8,3494.2],[4660.6,3509.3],[4619.4,3524.3],[4578.2,3539.2],[4537.0,3554.2],[4495.8,3569.2],[4454.6,3584.2],[4413.5,3599.3],[4372.3,3614.5],[4331.2,3629.6],[4290.1,3644.8],[4249.0,3660.0],[4207.9,3675.3],[4166.8,3690.6],[4125.8,3706.0],[4084.7,3721.4],[4043.7,3736.7],[4002.5,3751.9],[3961.4,3767.2],[3920.3,3782.4],[3879.2,3797.5],[3838.1,3812.7],[3797.0,3827.9],[3755.9,3843.2],[3714.8,3858.5],[3673.7,3873.7],[3632.6,3888.9],[3591.4,3904.0],[3550.3,3919.2],[3509.2,3934.3],[3468.0,3949.5],[3426.9,3964.7],[3385.8,3979.8],[3344.7,3995.1],[3303.6,4010.3],[3262.5,4025.6],[3221.4,4040.9],[3180.3,4056.1],[3139.2,4071.4],[3098.1,4086.6],[3057.0,4101.7],[3015.8,4116.7],[2974.6,4131.8],[2933.4,4146.8],[2892.2,4161.7],[2851.0,4176.7],[2811.1,4194.6],[2779.9,4224.9],[2755.7,4261.4],[2720.0,4286.1],[2677.0,4291.2],[2633.8,4283.9],[2590.0,4282.2],[2547.0,4290.2],[2505.7,4304.7],[2464.6,4319.9],[2423.1,4334.1],[2382.2,4349.9],[2341.2,4365.3],[2299.6,4379.1],[2257.5,4391.3],[2214.7,4400.7],[2171.3,4407.0],[2127.7,4411.8],[2084.1,4416.1],[2040.4,4420.0],[1996.8,4423.7],[1953.1,4427.7],[1909.4,4431.3],[1865.7,4434.9],[1822.1,4438.8],[1778.4,4442.6],[1734.7,4446.5],[1691.1,4450.3],[1647.4,4454.0],[1603.7,4457.8],[1560.1,4461.6],[1516.4,4465.5],[1472.7,4469.5],[1429.1,4473.5],[1385.4,4477.6],[1341.8,4481.7],[1298.2,4485.8],[1254.5,4489.6],[1210.8,4493.4],[1167.2,4497.3],[1123.5,4501.4],[1079.9,4505.4],[1036.2,4509.3],[992.5,4513.2],[948.9,4517.0],[905.2,4520.8],[861.5,4524.5],[817.8,4528.0],[774.1,4531.7],[730.5,4535.3],[686.8,4539.1],[643.1,4542.9],[599.4,4546.7],[555.7,4548.7],[511.8,4547.7],[468.2,4543.8],[424.8,4537.9],[381.5,4531.0],[338.3,4523.4],[300.0,4504.6],[300.8,4462.4],[311.9,4420.0],[322.5,4377.5],[334.2,4335.2],[346.0,4293.0],[357.8,4250.8],[369.7,4208.6],[381.6,4166.4],[393.7,4124.3],[405.6,4082.1],[417.4,4039.8],[429.2,3997.6],[441.0,3955.4],[452.6,3913.1],[464.1,3870.8],[476.0,3828.6],[487.8,3786.4],[499.3,3744.1],[510.8,3701.8],[522.6,3659.6],[534.5,3617.4],[546.2,3575.2],[557.9,3532.9],[569.7,3490.7],[581.6,3448.5],[593.8,3406.4],[607.8,3364.9],[624.9,3324.5],[643.3,3284.8],[661.5,3244.9],[679.8,3205.1],[698.6,3165.4],[717.2,3125.7],[736.0,3086.2],[755.3,3046.8],[774.5,3007.4],[793.3,2967.8],[812.6,2928.4],[831.8,2889.0],[850.8,2849.5],[869.8,2810.0],[888.9,2770.6],[907.6,2730.9],[926.2,2691.2],[946.0,2652.1],[968.2,2614.3],[992.3,2577.8],[1016.5,2541.2],[1040.7,2504.6],[1065.3,2468.4],[1090.0,2432.1],[1114.6,2395.8],[1139.6,2359.8],[1164.5,2323.7],[1189.1,2287.5],[1213.9,2251.3],[1238.6,2215.1],[1263.4,2179.0],[1288.0,2142.7],[1312.0,2106.0],[1336.0,2069.3],[1360.1,2032.7],[1384.4,1996.2],[1411.6,1962.0],[1448.0,1937.9],[1488.3,1920.8],[1528.7,1903.8],[1569.3,1887.2],[1609.7,1870.3],[1648.6,1850.2],[1679.6,1819.7],[1695.6,1779.1],[1692.9,1735.8],[1677.4,1694.8],[1657.7,1655.6],[1637.7,1616.6],[1617.3,1577.8],[1596.6,1539.2],[1576.4,1500.3],[1556.5,1461.2],[1537.8,1421.6],[1536.2,1380.5],[1575.7,1363.0],[1617.8,1351.0],[1660.1,1339.3],[1702.4,1327.9],[1744.8,1316.6],[1787.0,1304.9],[1829.3,1293.3],[1871.5,1281.5],[1913.8,1270.0],[1956.1,1258.6],[1998.5,1247.3],[2040.9,1236.1],[2083.2,1224.8],[2125.7,1213.8],[2168.1,1202.8],[2210.5,1191.6],[2252.8,1180.1],[2295.1,1168.6],[2337.4,1157.0],[2379.5,1145.0],[2421.0,1130.8],[2461.2,1113.3],[2500.2,1093.5],[2538.3,1071.7],[2576.0,1049.3],[2614.0,1027.5],[2651.6,1004.9],[2689.1,982.2],[2726.7,959.7],[2764.8,938.1],[2803.8,918.0],[2843.3,899.2],[2882.7,879.8],[2921.4,859.2],[2959.6,837.8],[2997.1,815.1],[3033.8,791.1],[3069.5,765.7],[3104.1,738.8],[3137.6,710.5],[3171.2,682.4],[3208.0,658.6],[3247.2,639.0],[3288.3,624.0],[3331.4,616.3],[3375.2,615.4],[3418.5,621.8],[3460.3,635.0],[3499.6,654.2],[3536.2,678.4],[3571.0,705.0],[3604.3,733.5],[3636.7,763.0],[3672.2,788.5],[3713.7,801.9],[3757.4,805.4],[3801.2,805.4],[3845.0,802.8],[3888.7,799.1],[3932.2,794.4],[3975.2,785.7],[4015.7,769.2],[4051.1,743.5],[4081.2,711.7],[4109.8,678.5],[4142.7,649.6],[4180.4,627.4],[4221.0,611.1],[4263.8,601.8],[4307.6,602.4],[4350.8,609.5],[4392.1,623.9],[4430.3,645.2],[4466.0,670.8],[4501.2,696.8],[4539.6,717.8],[4582.0,728.6],[4625.7,730.0],[4668.7,721.6],[4711.2,711.3],[4753.8,700.6],[4796.1,689.1],[4838.4,677.7],[4880.8,666.4],[4923.5,656.6],[4967.1,654.0],[5010.8,657.9],[5054.1,664.4],[5097.6,670.1],[5140.9,665.2],[5183.2,653.7],[5225.9,643.8],[5268.5,633.6],[5311.3,623.9],[5353.9,613.6],[5396.4,602.9],[5438.9,592.2],[5481.4,581.3],[5523.8,570.4],[5566.3,559.4],[5608.7,548.4],[5651.2,537.9],[5693.6,526.7],[5730.9,504.9],[5748.9,465.3],[5770.3,427.7],[5806.8,404.0],[5848.6,390.7],[5890.4,377.5],[5927.9,356.0],[5950.2,318.5],[5988.6,300.1],[6032.4,300.0],[6076.2,300.9],[6120.0,302.1],[6163.9,303.1],[6207.7,304.1],[6251.5,304.7],[6295.3,305.2],[6339.2,305.8],[6383.0,306.4],[6426.8,307.2],[6470.7,307.8],[6514.5,308.4],[6558.3,309.0],[6602.2,309.7],[6646.0,310.2],[6689.8,310.5],[6733.7,310.8],[6777.5,311.2],[6821.3,311.8],[6865.1,313.1]];   // Le Mans 24h (GTR2, Sarthe): jalur tengah dari 2004Lemans.AIW, skala 1,459 u/m
// Daytona International Speedway: oval NASCAR 4,02 km (banking 31°) & road course 5,73 km. Elemen ke-3 tiap titik = banking (derajat)
const P_NASCAR=[[1060.9,1045.7],[1232.2,984.8],[1403.4,904.9],[1631.7,889.6,10],[1841.1,840.2,26],[1993.3,718.4,31],[2069.4,535.7,31],[2080.8,345.4,31],[2031.3,185.6,31],[1879.1,86.6,26],[1669.8,63.8,10],[1251.2,60.0],[832.6,60.0],[452.0,63.8],[242.7,86.6,10],[109.5,200.8,26],[60.0,383.5,31],[63.8,573.8,31],[128.5,745.0,26],[280.7,847.8,10],[490.0,889.6],[718.4,904.9],[889.6,984.8]];
const P_DAYTONA=[[1285,1325],[1500,1300],[1700,1230],[1830,1130],[1885,1040],[1850,980],[1700,935],[1600,905],[1500,872],[1350,868],[1250,850],[1195,805],[1250,757],[1450,738],[1700,742],[1890,742],[2050,640],[2200,540],[2290,485],[2330,540],[2290,620],[2150,740],[2000,880],[1975,960],[2010,1010],[2130,1040],[2260,1020],[2400,940,8],[2500,780,20],[2545,600,28],[2520,430,28],[2420,290,20],[2250,160,8],[2000,100],[1500,95],[1170,93],[1080,130],[1040,165],[960,168],[880,150],[830,115],[700,90],[450,100],[250,190,8],[120,350,20],[50,560,28],[70,740,28],[180,900,20],[400,1020,8],[700,1140],[1000,1250],[1150,1305]].map(p=>[p[0]*.8,p[1]*.8,...p.slice(2)]);
const P_H1=[[300,800],[600,800],[900,790],[1200,760],[1400,700],[1480,600,10],[1440,490,10],[1320,440,10],[1180,470],[1080,540],[1000,620],[880,600],[820,500],[880,400],[1000,330],[1100,250],[1050,150,10],[920,100,10],[780,160],[700,260],[580,300],[440,250],[330,150],[200,110,10],[110,200,10],[130,330],[260,420],[300,520],[200,620,10],[130,720,10],[190,790]],P_H2=[[400,850],[700,860],[1000,840],[1250,780],[1400,660,10],[1380,520,10],[1250,450],[1120,500],[1050,620],[930,680],[800,620,10],[780,500,10],[870,420],[990,380],[1090,300],[1090,180,10],[980,110,10],[830,130],[730,230],[600,240],[480,160],[330,120,10],[190,190,10],[160,320],[250,430],[380,470],[420,580,10],[330,660,10],[220,740],[260,830]],P_MT=P_H1.map(p=>[1600-p[0],p[1],...p.slice(2)]);
const PTS={nascar:P_NASCAR,daytona:P_DAYTONA,hill1:P_H1,hill2:P_H2,mtn:P_MT,lemans:P_LEMANS,monza:P_MONZA,eifel:P_EIFEL,bay:P_BAY,alp:P_ALP,grand:P_GRAND,sprint:P_SPR};let MODD=null;if(/^mod_/.test(MID)){try{MODD=JSON.parse(localStorage.getItem('prcMods')||'[]').find(m=>m.id===MID)||null}catch(_){}if(MODD){const v2=MODD.v===2,q=MODD.pts.map(p=>p.slice()),n=q.length;for(let it=0;it<(v2?1:2);it++){const c=q.map(p=>p.slice());for(let i=0;i<n;i++){const a=c[(i+n-1)%n],b=c[(i+1)%n];q[i][0]=a[0]*.25+c[i][0]*.5+b[0]*.25;q[i][1]=a[1]*.25+c[i][1]*.5+b[1]*.25}}
 for(let it=0;it<300;it++){let ch=0;const c=q.map(p=>p.slice());for(let i=0;i<n;i++){const a=c[(i+n-1)%n],b=c[i],d=c[(i+1)%n],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bd=Math.hypot(d[0]-b[0],d[1]-b[1]),ad=Math.hypot(d[0]-a[0],d[1]-a[1]),cr=Math.abs((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0])),r=cr>1e-6?ab*bd*ad/(2*cr):1e9;if(r<(v2?38:55)){q[i][0]=b[0]+((a[0]+d[0])/2-b[0])*.5;q[i][1]=b[1]+((a[1]+d[1])/2-b[1])*.5;ch=1}}if(!ch)break}
 PTS[MID]=q;
 // profil tinggi: haluskan (hilangkan lonjakan yang bikin mobil terbang) + batasi kemiringan maksimum 9%
 if(v2)MODD.hs=MODD.h;else{let h=MODD.h.slice();const m=h.length;for(let it=0;it<14;it++){const c=h.slice();for(let i=0;i<m;i++)h[i]=(c[(i+m-1)%m]+2*c[i]+c[(i+1)%m])/4}
 let L=0;for(let i=0;i<n;i++)L+=Math.hypot(q[i][0]-q[(i+1)%n][0],q[i][1]-q[(i+1)%n][1]);const mx=.09*L/m;let md=0;for(let i=0;i<m;i++)md=Math.max(md,Math.abs(h[(i+1)%m]-h[i]));if(md>mx)h=h.map(v=>v*mx/md);MODD.hs=h}}}
const MODH=u=>{const h=MODD.hs||MODD.h,m=h.length,f=((u%1)+1)%1*m,i=Math.floor(f),k=f-i,p0=h[(i+m-1)%m],p1=h[i%m],p2=h[(i+1)%m],p3=h[(i+2)%m];return .5*(2*p1+(p2-p0)*k+(2*p0-5*p1+4*p2-p3)*k*k+(3*p1-p0-3*p2+p3)*k*k*k)};
if(!PTS[MID])MID='monza';
let SCV;try{SCV=JSON.parse(localStorage.getItem('prc')||'{}').sc}catch(_){}
const MSC=+SCV>0?+SCV:(/^mod_/.test(MID)?1.6:2);   // skala ukuran map (semua map lebih besar, mod map juga)
const P=PTS[MID].map(p=>[p[0]*MSC,p[1]*MSC,p[2]]);var RPL={on:0,fr:[],t:0,play:1,sp:1,pl:0,cam:'TV',acc:0},RF={x:0,y:0};
const dst=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lp=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
const wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
// ===== MULTIPLAYER 2-12 pemain, tanpa bot: kode room lewat PeerJS. Host pilih map & kelas, pemain lain pilih kendaraan di kelas itu =====
const MP={on:0,host:0,me:0,peers:[],roster:[],acc:0,dc:null,pk:null,nid:1,cfgOk:0};
const esc=t=>String(t).replace(/[<>&"']/g,''),mpNm=()=>($('mpN').value.trim()||'Pemain').slice(0,12),mpMsg=t=>$('mpM').textContent=t,mpKey=()=>$('mpK').value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),
  MPMAPS=[['lemans','LE MANS'],['monza','MONZA'],['eifel','EIFEL'],['bay','BAY'],['alp','ALP'],['grand','GRAND'],['sprint','SPRINT'],['nascar','DAYTONA OVAL'],['daytona','DAYTONA ROAD'],['hill1','KAMEN PASS'],['hill2','SERPENT CLIFF'],['mtn','GUNUNG ASCENT']],MPCLS=[['gt3','GT3']],
  mpCfgMsg=()=>({t:'cfg',rn:MP.rn||'',map:MID,sc:MSC,cls:opt.cls,mode:opt.mode,laps:opt.laps,e24:+opt.e24>0?1:0,eh:opt.eh===undefined?15:+opt.eh,bots:MP.bots|0});
function mpMark(){document.querySelectorAll('[data-mm]').forEach(b=>b.classList.toggle('on',b.dataset.mm===(MP.selMap||MID)));document.querySelectorAll('[data-mc]').forEach(b=>b.classList.toggle('on',b.dataset.mc===opt.cls))}
function mpVeh(){if(MP.dc&&MP.dc.open)mpTx({t:'veh',car:opt.car,paint:opt.paint,team:opt.team|0})}
function mpInfo(){$('mpI').textContent='Map '+(MODD?MODD.name:MID.toUpperCase())+' · '+opt.cls.toUpperCase()+' · '+opt.laps+' lap'+(+(MP.host?opt.e24:MP.e24)>0?' · 24 MENIT mulai '+hh24(MP.host?opt.eh:MP.eh):'')+(MP.bots?' · '+(MP.bots|0)+' bot':'');$('mpVn').textContent='Kendaraanmu: '+veh(opt.car).n;mpMark();if(!MP.host&&MP.cfgOk)mpVeh()}
function mpTx(m,ex){const t=JSON.stringify(m);if(MP.host){for(const p of MP.peers)if(p!==ex&&p.dc&&p.dc.open)p.dc.send(t)}else if(MP.dc&&MP.dc.open)MP.dc.send(t)}
function mpList(){try{window.mpOptUp&&mpOptUp()}catch(_){}const a=[{n:mpNm()+' (host)',ok:1}];for(const p of MP.peers)if(!p.gone&&p.dc&&p.dc.open)a.push({n:p.name||'Teman '+p.id,ok:!!p.ready});
  $('mpPL').innerHTML='<b>Pemain '+a.length+'/12</b>'+a.map(x=>'<div>'+(x.ok?'✅ ':'⏳ ')+esc(x.n)+(x.ok?'':' <small>(memilih kendaraan)</small>')+'</div>').join('');mpTx({t:'lob',l:a})}
function mpWire(c,p){c.on('data',d=>{try{mpRx(typeof d==='string'?JSON.parse(d):d,p)}catch(_){}});c.on('close',()=>{if(p||c===MP.dc)mpLeft(p)});c.on('error',()=>{if(p||c===MP.dc)mpLeft(p)})}
function chatAdd(n,m){const t=esc(n).slice(0,12)+': '+String(m).slice(0,80),l=$('mpCL'),d=document.createElement('div');d.textContent=t;l.appendChild(d);l.scrollTop=l.scrollHeight;
  const c=$('cht'),r=document.createElement('div');r.textContent=t;c.appendChild(r);while(c.children.length>6)c.firstChild.remove();setTimeout(()=>r.remove(),9000)}
function chatSend(i){const v=i.value.trim().slice(0,80);if(!v)return;i.value='';const n=mpNm();chatAdd(n,v);mpTx({t:'c',n,m:v})}
function nameTag(txt){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='bold 34px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=7;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(txt,128,34);g.fillStyle='#fff';g.fillText(txt,128,34);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(16,4,1);s.position.y=12.5;s.renderOrder=20;return s}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')e.stopImmediatePropagation()},true);addEventListener('keyup',e=>{if(e.target&&e.target.tagName==='INPUT')e.stopImmediatePropagation()},true);
function mpGone(id){const e=ai.find(c=>c.net&&c.id===id);if(e){e.tx=undefined;e.x=e.y=1e7;e.p=-1e6}}
function mpLeft(p){if(MP.host&&p){if(p.gone)return;p.gone=1;mpGone(p.id);mpTx({t:'x',id:p.id});mpList()}else if(!MP.host){$('mpGS').textContent='⚠ Koneksi ke host terputus';if(!MP.on)mpRejoin()}}
function modHave(id){try{return JSON.parse(localStorage.getItem('prcMods')||'[]').some(x=>x.id===id)}catch(_){return false}}
function mpGetMap(m){const d=m.md;if(!d||!d.id||!Array.isArray(d.pts))return;try{const a=JSON.parse(localStorage.getItem('prcMods')||'[]');if(!a.some(x=>x.id===d.id)){a.unshift(d);localStorage.setItem('prcMods',JSON.stringify(a))}}catch(_){$('mpGS').textContent='⚠ Penyimpanan penuh, hapus mod lama.';return}
  $('mpGS').textContent='Map mod "'+esc(d.name||'')+'" diterima, memuat ulang…';try{sessionStorage.setItem('mpR',JSON.stringify({k:mpKey(),n:mpNm(),a:1}))}catch(_){}opt.map=d.id;opt.resume='mpS';sv();location.reload()}
function mpCfgIn(m){const mod=/^mod_/.test(m.map);if(!PTS[m.map]&&!(mod&&modHave(m.map))){if(mod){$('mpGS').textContent='Mengunduh map mod dari host…';try{MP.dc.send(JSON.stringify({t:'needmap',id:m.map}))}catch(_){}}else $('mpGS').textContent='⚠ Map host tidak dikenal';return}
  const L=CLK[m.cls]||CLK.gt3;opt.cls=m.cls;opt.mode=m.mode;opt.laps=m.laps;MP.e24=+m.e24||0;MP.eh=m.eh;MP.bots=m.bots|0;if(!L.includes(opt.car))opt.car=L[0];sv();
  if(m.map!==MID||(+m.sc>0&&+m.sc!==MSC)){$('mpGS').textContent='Pindah ke map '+(mod?'mod':m.map.toUpperCase())+'…';try{sessionStorage.setItem('mpR',JSON.stringify({k:mpKey(),n:mpNm(),a:1}))}catch(_){}opt.map=m.map;if(+m.sc>0)opt.sc=String(m.sc);opt.resume='mpS';sv();location.reload();return}
  MP.cfgOk=1;applyCar();mark();mpInfo();mpVeh();MP.rn=m.rn||'';$('mpGS').textContent='✅ Masuk '+(m.rn?'"'+String(m.rn).replace(/[<>&]/g,'')+'" ':'lobby ')+'('+m.cls.toUpperCase()+'). Pilih kendaraanmu, lalu tunggu host memulai.'}
function mpRx(m,p){
  if(p)p.last=performance.now();else MP.rxT=performance.now();if(m.t==='pg')return;
  if(m.t==='p'){mpApply(m);if(MP.host)mpTx(m,p);return}
  if(m.t==='x'){mpGone(m.id);return}
  if(m.t==='c'){chatAdd(m.n,m.m);if(MP.host)mpTx(m,p);return}
  if(MP.host){if(m.t==='hi'){p.name=esc(m.n);p.dc.send(JSON.stringify({t:'wel',id:p.id}));p.dc.send(JSON.stringify(mpCfgMsg()));mpList()}
    else if(m.t==='veh'){p.car=+m.car;p.paint=+m.paint;p.team=+m.team||0;p.ready=1;mpList()}
    else if(m.t==='needmap'&&MODD&&m.id===MODD.id){try{p.dc.send(JSON.stringify({t:'mapd',md:{v:MODD.v,id:MODD.id,name:MODD.name,pts:MODD.pts,h:MODD.h,km:MODD.km,pi:MODD.pi,po:MODD.po,ps:MODD.ps,fa:MODD.fa,fb:MODD.fb,fs:MODD.fs}}))}catch(_){}}return}
  if(m.t==='wel')MP.me=m.id;
  else if(m.t==='full')$('mpGS').textContent='⚠ Room penuh (maks 12) atau balapan sudah dimulai.';
  else if(m.t==='cfg')mpCfgIn(m);
  else if(m.t==='mapd')mpGetMap(m);
  else if(m.t==='lob')$('mpGL').innerHTML='<b>Pemain '+m.l.length+'/12</b>'+m.l.map(x=>'<div>'+(x.ok?'✅ ':'⏳ ')+esc(x.n)+'</div>').join('');
  else if(m.t==='go'){if(m.map!==MID)return;MP.roster=m.r;MP.e24=+m.e24||0;MP.eh=m.eh;MP.on=1;opt.laps=m.laps;begin();WX.pl=m.wx}}
function mpStart(){const ps=MP.peers.filter(p=>!p.gone&&p.dc&&p.dc.open),h=$('mpHS');
  if(!ps.length&&!(MP.bots>0)){h.textContent='Minimal 2 pemain atau tambahkan bot.';return}
  const w=ps.find(p=>!p.ready);if(w){h.textContent='⏳ Menunggu '+(w.name||'teman')+' siap (memilih kendaraan / pindah map).';return}
  MP.peers=ps;MP.roster=[{id:0,name:mpNm(),slot:0,car:opt.car,paint:opt.paint,team:opt.team|0}].concat(ps.map((p,i)=>({id:p.id,name:p.name,slot:i+1,car:p.car,paint:p.paint,team:p.team|0})));{const B=Math.max(0,Math.min(80,MP.bots|0)),BL=CLK[opt.cls]||CLK.gt3;for(let b=0;b<B;b++)MP.roster.push({id:100+b,name:'BOT '+(b+1),slot:ps.length+1+b,car:BL[b%BL.length],paint:-1,team:0,bot:1})}MP.e24=+opt.e24>0?1:0;MP.eh=opt.eh===undefined?15:+opt.eh;MP.me=0;MP.on=1;begin();
  mpTx({t:'go',r:MP.roster,wx:WX.pl,laps:opt.laps,map:MID,e24:MP.e24,eh:MP.eh})}
function mpClose(){MP.on=0;try{MP.bc&&MP.bc.destroy()}catch(_){}MP.bc=null;try{MP.pk&&MP.pk.destroy()}catch(_){}MP.pk=MP.dc=null;MP.peers=[];MP.host=0;MP.me=0;MP.nid=1;MP.cfgOk=0;MP.ctx=0;MP.bots=0;MP.e24=0;
  $('mpPL').innerHTML='';$('mpHP').hidden=$('mpGP').hidden=1;$('mpC').hidden=0;$('mpHome').hidden=0;$('mpJ').hidden=$('mpF').hidden=1;$('mpCh').hidden=$('chT').hidden=$('chB').hidden=$('cht').hidden=1}
function mpGrid(){const G=q=>{const i=(N-4-GRW*(q>>1)-(q&1)*GRS+N)%N;return{i,o:q&1?GRL:-GRL,p:-(4+GRW*(q>>1)+(q&1)*GRS)}},me=MP.roster.find(r=>r.id===MP.me)||MP.roster[0],rem=MP.roster.filter(r=>r!==me);
  let g=G(me.slot);Object.assign(pl,{x:X[g.i]+NX[g.i]*g.o,y:Y[g.i]+NY[g.i]*g.o,i:g.i,pp:g.p});ca=pl.a;
  ai.forEach((e,j)=>{const r=rem[j];if(!r)return;g=G(r.slot);if(r.bot&&MP.host){Object.assign(e,{bot:1,bid:r.id,p:g.p,o:g.o,lane:g.o,tl:g.o,name:r.name});apos(e);if(acars[j]&&!acars[j].userData.bt){acars[j].userData.bt=1;try{acars[j].add(nameTag(r.name))}catch(_){}}return}const cid=veh(r.car)?r.car:0,sp=veh(cid),tl=KD(cid)===2?null:(teamsOf(cid)[r.team|0]||teamsOf(cid)[0]),pc=PAINTS[r.paint]??-1,col=pc<0?(tl?tl.c:sp.c):pc,k=KD(cid);
    Object.assign(e,{net:1,id:r.id,name:r.name,k,p:g.p,o:g.o,lane:g.o,tl:g.o,col:'hsl('+(r.slot*67%360)+',80%,55%)'});apos(e);
    scene.remove(acars[j]);const m=k===2?mkBike(col,sp.a,sp.num,false):mkCar(cid,col,tl?tl.a:sp.a,sp.num||63,false,tl);m.add(nameTag(r.name));scene.add(m);acars[j]=m});$('chT').hidden=0;$('cht').hidden=0}
function mpSend(){MP.acc=0;const f=(v,d)=>+v.toFixed(d);mpTx({t:'p',s:MP.seq=(MP.seq||0)+1,id:MP.me,x:f(pl.x,1),y:f(pl.y,1),a:f(pl.a,3),vx:f(pl.vx,1),vy:f(pl.vy,1),p:f(pl.pp,2),f:pl.fin?1:0,tr:pl.tire,fl:pl.fOn?1:0,lm:pl.lm|0});if(MP.host)for(const e of ai){if(!e.bot||e.net)continue;const sp=Math.max(0,e.v||0),a=e.a||0;mpTx({t:'p',s:MP.seq,id:e.bid,x:f(e.x,1),y:f(e.y,1),a:f(a,3),vx:f(Math.sin(a)*sp,1),vy:f(-Math.cos(a)*sp,1),p:f(e.p,2),f:(e.fin||e.gone)?1:0,tr:e.tire|0,fl:e.fOn?1:0,lm:e.lm|0})}}
function mpApply(m){const e=ai.find(c=>c.net&&c.id===m.id);if(!e)return;if(m.s!==undefined){if(e.ls!==undefined&&m.s<e.ls)return;e.ls=m.s}const t=performance.now();e.tx=m.x;e.ty=m.y;e.ta=m.a;e.tvx=m.vx;e.tvy=m.vy;e.tp=m.p;e.tt=t;e.fin=m.f;e.tire=m.tr;e.fOn=!!m.fl;e.lm=m.lm|0;
  (e.q||(e.q=[])).push({t,x:m.x,y:m.y,a:m.a,p:m.p,vx:m.vx,vy:m.vy});if(e.q.length>14)e.q.shift()}
// tabrakan dengan pemain lain: impuls dan dorongan ke mobilmu sendiri (pemain lain menghitung bagiannya di perangkatnya)
function mpCollide(e){if(pl.auto||e.tx===undefined||Math.abs(pl.x-e.x)>40||Math.abs(pl.y-e.y)>40)return;
  let bd=0,bx=0,by=0,bu=0;const TH=KR[pl.k]+KR[e.k||0];
  for(const u of KO[pl.k])for(const z of KO[e.k||0]){const ex=pl.x+Math.sin(pl.a)*u-e.x-Math.sin(e.a)*z,ey=pl.y-Math.cos(pl.a)*u-e.y+Math.cos(e.a)*z,ed=Math.hypot(ex,ey);if(ed<TH&&TH-ed>bd){bd=TH-ed;bx=ex/(ed||1);by=ey/(ed||1);bu=u}}
  if(bd<=0)return;const vn=(pl.vx-e.tvx)*bx+(pl.vy-e.tvy)*by;
  if(vn<0){const j=-1.4*vn/2;pl.vx+=bx*j;pl.vy+=by*j;sh=Math.min(.45,-vn*.012);pl.w+=Math.max(-1.3,Math.min(1.3,bu*j*(Math.sin(pl.a)*by+Math.cos(pl.a)*bx)*.006))}
  pl.x+=bx*bd*.5;pl.y+=by*bd*.5}
function mpStep(dt){const now=performance.now(),k=Math.min(1,dt*10),rt=now-110;   // render 110 ms di masa lalu: gerak lawan mulus walau paket telat/jitter
  for(const e of ai){if(!e.net||e.tx===undefined)continue;const q=e.q,sp=Math.hypot(e.tvx,e.tvy);
    if(q&&q.length>1){let j=q.length-1;while(j>0&&q[j].t>rt)j--;let ix,iy,ia,ip;
      if(j>=q.length-1||q[j].t>rt){const A=q[j],g=Math.min(.25,Math.max(0,(rt-A.t)/1000));ix=A.x+A.vx*g;iy=A.y+A.vy*g;ia=A.a;ip=A.p+Math.hypot(A.vx,A.vy)*g/ds}
      else{const A=q[j],B=q[j+1],al=Math.max(0,Math.min(1,(rt-A.t)/Math.max(1,B.t-A.t)));ix=A.x+(B.x-A.x)*al;iy=A.y+(B.y-A.y)*al;ia=A.a+wr(B.a-A.a)*al;ip=A.p+(B.p-A.p)*al}
      if(Math.hypot(ix-e.x,iy-e.y)>150){e.x=ix;e.y=iy;e.a=ia;e.p=ip}else{const kk=Math.min(1,dt*25);e.x+=(ix-e.x)*kk;e.y+=(iy-e.y)*kk;e.a+=wr(ia-e.a)*kk;e.p+=(ip-e.p)*kk}e.v=sp;continue}
    const ag=Math.min(.25,(now-e.tt)/1000),px=e.tx+e.tvx*ag,py=e.ty+e.tvy*ag;
    if(Math.hypot(px-e.x,py-e.y)>150){e.x=px;e.y=py;e.a=e.ta;e.p=e.tp}else{e.x+=(px-e.x)*k;e.y+=(py-e.y)*k;e.a+=wr(e.ta-e.a)*k;e.p+=(e.tp+sp*ag/ds-e.p)*k}e.v=sp}
  if(st==='race')for(const e of ai)if(e.net)mpCollide(e);
  if(st==='race'||st==='done'){MP.acc+=dt;if(MP.acc>=.05)mpSend()}}
$('mpCS').onclick=()=>chatSend($('mpCI'));$('mpCI').onkeydown=e=>{if(e.key==='Enter')chatSend(e.target)};
$('chS').onclick=()=>chatSend($('chI'));$('chI').onkeydown=e=>{if(e.key==='Enter')chatSend(e.target)};$('chT').onclick=()=>{const b=$('chB');b.hidden=!b.hidden;if(!b.hidden)$('chI').focus()};
$('enB').onclick=()=>{opt.endu=1;opt.cls='wec';opt.mode='car';if(MID!=='lemans'){opt.map='lemans';opt.resume=1;sv();location.reload();return}sv();show('carS')};
$('mpB').onclick=()=>{mpInfo();show('mpS')};$('mpBk').onclick=()=>{mpClose();mpMsg('');show('m0')};$('mpGo').onclick=mpStart;
$('mpMaps').innerHTML=MPMAPS.map(m=>'<button class="mb sm" data-mm="'+m[0]+'">'+m[1]+'</button>').join('');
$('mpCl').innerHTML=MPCLS.map(m=>'<button class="mb sm" data-mc="'+m[0]+'">'+m[1]+'</button>').join('');
$('mpHT').onclick=()=>{$('mpHset').hidden=!$('mpHset').hidden;mpMark()};
document.querySelectorAll('.mpv').forEach(b=>b.onclick=()=>show('carS'));
MP.selMap=MID;
const mpView=v=>{$('mpHome').hidden=v!=='h';$('mpJ').hidden=v!=='j';$('mpF').hidden=v!=='f';if(v==='f')mpMark()};
$('suF').oninput=$('suR').oninput=$('suH').oninput=suSave;$('suZ').onclick=()=>{$('suF').value=$('suR').value=$('suH').value=50;suSave()};$('suG').onclick=()=>{suSave();begin()};$('suB').onclick=()=>show(SUO.ret==='mp'?'mpS':'carS');
$('mpJb').onclick=()=>{mpView('j');mpShowList()};$('mpSu').onclick=()=>suOpen('mp');$('mpCb').onclick=()=>mpView('f');$('mpBk1').onclick=$('mpBk2').onclick=()=>{mpView('h');mpMsg('')};
$('mpJc').onclick=()=>{const b=$('mpJcb');b.hidden=!b.hidden;if(!b.hidden)$('mpK').focus()};$('mpRf').onclick=()=>mpShowList();
[$('mpK'),$('mpK2')].forEach(i=>i.oninput=()=>{i.value=i.value.toUpperCase().replace(/[^A-Z]/g,'')});
$('mpMaps').onclick=e=>{const v=e.target.dataset&&e.target.dataset.mm;if(!v)return;MP.selMap=v;mpMark()};
$('mpCl').onclick=e=>{const v=e.target.dataset&&e.target.dataset.mc;if(!v)return;opt.cls=v;opt.mode=v==='moto'?'moto':'car';const L=CLK[v];if(!L.includes(opt.car))opt.car=L[0];sv();applyCar();mpInfo()};
try{const r=JSON.parse(sessionStorage.getItem('mpR')||'null');if(r){sessionStorage.removeItem('mpR');$('mpK').value=r.a?(r.k||''):'';$('mpN').value=r.n||'Pemain';if(r.h){$('mpRn').value=r.rn||'';$('mpK2').value=r.k||'';if(r.cl)opt.cls=r.cl}if(r.a)setTimeout(()=>$('mpG').click(),700);if(r.h)setTimeout(()=>$('mpH').click(),900)}}catch(_){}
$('mpCode').style.cursor='pointer';$('mpCode').onclick=()=>{const l=location.origin+location.pathname+'?room='+MP.code,done=()=>{$('mpHS').textContent='📋 Link & kode tersalin: '+MP.code};try{navigator.clipboard.writeText(l).then(done,()=>prompt('Salin link:',l))}catch(_){prompt('Salin link:',l)}};
try{const q=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);if(q.length===4){$('mpK').value=q;setTimeout(()=>{try{$('mpB').click();mpView('j');$('mpJcb').hidden=0;mpShowList()}catch(_){}},400)}}catch(_){}
const PCFG={config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:stun2.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:global.stun.twilio.com:3478'},{urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turns:openrelay.metered.ca:443?transport=tcp','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'},{urls:['turn:freestun.net:3478','turns:freestun.net:5349'],username:'free',credential:'free'}],iceCandidatePoolSize:6},debug:0};
// lobi publik otomatis: host membuka 'suar' di slot polyrace-pub-1..8 yang membalas kode room; pemain yang menekan GABUNG memindai slot itu
const mpBeacon=k=>{let i=1;const mk=()=>{if(!MP.host)return;const b=new Peer('polyrace-pub-'+i,PCFG);MP.bc=b;
  b.on('connection',c=>c.on('open',()=>{try{c.send(JSON.stringify({code:k,rn:MP.rn,st:MP.on?'race':'lobby',nm:mpNm(),map:MID,cl:((typeof MPCLS!=='undefined'&&MPCLS.find(m=>m[0]===opt.cls))||[0,opt.cls||''])[1],n:1+MP.peers.filter(x=>!x.gone).length}))}catch(_){}setTimeout(()=>{try{c.close()}catch(_){}},900)}));
  b.on('error',e=>{if(e.type==='unavailable-id'&&i<8){i++;try{b.destroy()}catch(_){}setTimeout(mk,80)}});
  b.on('disconnected',()=>{if(MP.bc===b&&MP.host&&!b.destroyed)try{b.reconnect()}catch(_){}})};mk()};
const mpScan=cb=>{if(typeof Peer==='undefined'){mpMsg('Memuat library multiplayer…');needPeer(()=>mpScan(cb));return}
  mpMsg('🔎 Mencari server online…');const tp=new Peer(undefined,PCFG),res=[];let fin=0,pend=0;
  const done=()=>{if(fin)return;fin=1;try{tp.destroy()}catch(_){}cb(res)};
  tp.on('open',()=>{for(let i=1;i<=8;i++){pend++;let c;try{c=tp.connect('polyrace-pub-'+i,{reliable:true})}catch(_){pend--;continue}
    c.on('data',d=>{let o;try{o=typeof d==='string'?JSON.parse(d):d}catch(_){return}if(o&&/^[A-Z]{4}$/.test(o.code||'')&&!res.some(r=>r.code===o.code))res.push(o);pend--;if(pend<=0)done()})}
    setTimeout(done,4200)});
  tp.on('error',e=>{if(e.type==='peer-unavailable'){pend--;if(pend<=0&&tp.open)done()}else done()})};
const mpShowList=()=>{const L=$('mpLs'),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};L.innerHTML='';L.appendChild(mk('div','sub','🔎 Mencari server…'));
  mpScan(r=>{mpMsg('');L.innerHTML='';if(!r.length)L.appendChild(mk('div','sub','Belum ada server online. Buat lobby sendiri atau pakai Join by code.'));
    r.sort((a,b)=>(a.st==='race')-(b.st==='race')).forEach(o=>{const race=o.st==='race',b=mk('button','mb sv'+(race?' dis':'')),sp=mk('span');
      sp.appendChild(mk('b',0,String(o.rn||((o.nm||'Pemain')+"'s room")).slice(0,24)));sp.appendChild(mk('small',0,String(o.map||'').toUpperCase()+' · '+String(o.cl||'')+' · '+(o.n||1)+'/12'));
      b.appendChild(sp);b.appendChild(mk('i','bg '+(race?'rc':'lb'),race?'RACE':'LOBBY'));
      b.onclick=()=>{if(race){mpMsg('Balapan sudah dimulai, tunggu lobby berikutnya.');return}$('mpK').value=o.code;$('mpG').click()};L.appendChild(b)})})};
if(window.POLYRACE_TURN)PCFG.config.iceServers.unshift(window.POLYRACE_TURN);   // opsional: window.POLYRACE_TURN={urls:'turn:...',username:'..',credential:'..'}
const mpRk=()=>{const L='ABCDEFGHJKLMNPQRSTUVWXYZ';let s='';for(let i=0;i<4;i++)s+=L[Math.floor(Math.random()*L.length)];return s};   // 4 huruf acak (tanpa I/O)
$('mpH').onclick=()=>{if(typeof Peer==='undefined'){mpMsg('Memuat library multiplayer…');needPeer(()=>$('mpH').click());return}
  const pc=($('mpK2').value||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);if(pc&&pc.length!==4)return mpMsg('Kode privat harus 4 huruf (atau kosongkan untuk room publik).');
  if(MP.selMap&&MP.selMap!==MID){try{sessionStorage.setItem('mpR',JSON.stringify({h:1,k:pc,rn:$('mpRn').value,n:mpNm(),cl:opt.cls}))}catch(_){}mpMsg('Pindah ke map '+MP.selMap.toUpperCase()+'…');opt.map=MP.selMap;opt.resume='mpS';sv();location.reload();return}
  MP.priv=pc?1:0;MP.keepCode=pc;MP.rn=($('mpRn').value.trim()||(mpNm()+"'s room")).slice(0,24);
  mpMsg('');MP.host=1;$('mpCh').hidden=0;$('mpC').hidden=1;$('mpHset').hidden=1;$('mpHP').hidden=0;$('mpHS').textContent='Membuat lobby…';
  let keep=/^[A-Z]{4}$/.test(MP.keepCode||'')?MP.keepCode:'',tries=0;MP.keepCode='';
  const go=()=>{const k=keep||mpRk();MP.code=k;$('mpCode').textContent=MP.rn+' · Kode: '+k+(MP.priv?' (privat)':' (publik)')+'  — ketuk untuk salin link';   // kode 4 digit dibuat otomatis, bentrok = acak ulang
    const pk=MP.pk=new Peer('polyrace-'+k,PCFG);
    pk.on('open',()=>{$('mpHS').textContent='✅ Lobby aktif. '+(MP.priv?'Room privat: bagikan kode '+k+' ke temanmu.':'Room publik: tampil di daftar server online (kode '+k+').');mpList();if(!MP.priv)mpBeacon(k)});
    pk.on('disconnected',()=>{if(MP.pk===pk&&MP.host&&!pk.destroyed)try{pk.reconnect()}catch(_){}});   // jaga lobby tetap terdaftar di server
    pk.on('error',e=>{if(MP.pk!==pk)return;
      if(e.type==='unavailable-id'&&tries++<10){if(tries>3&&!MP.priv)keep='';try{pk.destroy()}catch(_){}setTimeout(()=>{if(MP.host)go()},keep?1500:60);return}
      if(['network','server-error','socket-error','socket-closed'].includes(e.type)){$('mpHS').textContent='⚠ Server perantara sibuk, mencoba lagi…';if(!pk.destroyed&&pk.disconnected)try{pk.reconnect()}catch(_){}return}
      mpClose();mpMsg('⚠ Gagal membuat lobby ('+e.type+'). Cek internet.')});
    pk.on('connection',c=>{if(MP.on||MP.peers.filter(x=>!x.gone).length>=11){c.on('open',()=>{c.send(JSON.stringify({t:'full'}));setTimeout(()=>c.close(),600)});return}
      const p={id:MP.nid++,dc:c,name:'',ready:0};MP.peers.push(p);mpWire(c,p)})};
  go()};
$('mpT').onclick=()=>{const out=$('mpTR'),c={host:0,srflx:0,relay:0};let pc,sig=-1,tm=8;out.textContent='⏳ Menguji koneksi… 8 dtk';
  const iv=setInterval(()=>{tm--;if(tm>0)out.textContent='⏳ Menguji koneksi… '+tm+' dtk'},1000);
  try{pc=new RTCPeerConnection(PCFG.config);pc.createDataChannel('t');pc.onicecandidate=e=>{if(e.candidate){const m=/ typ (host|srflx|relay)/.exec(e.candidate.candidate);if(m)c[m[1]]++}};pc.createOffer().then(o=>pc.setLocalDescription(o)).catch(()=>{})}catch(e){clearInterval(iv);out.textContent='⚠ Browser ini tidak mendukung WebRTC. Pakai Chrome/Safari terbaru.';return}
  const ps=()=>{if(typeof Peer==='undefined'){needPeer(ps);return}const t0=performance.now();let q;try{q=new Peer(undefined,PCFG)}catch(_){sig=-2;return}q.on('open',()=>{sig=Math.round(performance.now()-t0);try{q.destroy()}catch(_){}});q.on('error',()=>{if(sig<0)sig=-2;try{q.destroy()}catch(_){}})};ps();
  setTimeout(()=>{clearInterval(iv);try{pc.close()}catch(_){}
    const L=['Server perantara: '+(sig>0?'✅ terhubung ('+sig+' ms)':'⚠ tidak terjangkau'),'STUN (jaringan publik): '+(c.srflx?'✅ '+c.srflx+' kandidat':'⚠ tidak ada'),'Relay (TURN): '+(c.relay?'✅ tersedia':'⚠ tidak tersedia')];
    let v;if(sig<=0)v='⚠ Server perantara tidak terjangkau. Cek internet atau ganti jaringan (WiFi ⇄ data), lalu coba lagi.';
    else if(!c.srflx&&!c.relay)v='⚠ Tidak ada jalur jaringan. Izinkan WebRTC di browser / matikan VPN.';
    else if(c.relay)v='✅ Siap main, termasuk lintas jaringan.';
    else v='⚠ Bisa main di WiFi/hotspot yang sama atau jaringan terbuka. Lintas data seluler tertentu bisa gagal karena relay tidak tersedia.';
    out.innerHTML='';[L.join(' · '),v].forEach(t=>{const d=document.createElement('div');d.textContent=t;out.appendChild(d)})},8000)};
$('mpG').onclick=()=>{const k=mpKey();if(k.length!==4)return mpMsg('Isi kode room 4 huruf, atau pilih server dari daftar.');
  if(typeof Peer==='undefined'){mpMsg('Memuat library multiplayer…');needPeer(()=>$('mpG').click());return}
  mpMsg('');MP.host=0;MP.cfgOk=0;MP.rj=0;$('mpCh').hidden=0;$('mpC').hidden=1;$('mpHset').hidden=1;$('mpGP').hidden=0;$('mpGS').textContent='Mencari room '+k+'…';mpJoin(k,0)};

const fmt=t=>{const m=Math.floor(t/60);return m+':'+(t-m*60).toFixed(1).padStart(4,'0')};
// trek: spline Catmull-Rom sentripetal, lalu dibagi rata per jarak
const D=[],BKD=[],n=P.length;
for(let i=0;i<n;i++){
  const p0=P[(i+n-1)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];
  const t1=Math.sqrt(dst(p0,p1)),t2=t1+Math.sqrt(dst(p1,p2)),t3=t2+Math.sqrt(dst(p2,p3));
  for(let k=0;k<30;k++){const t=t1+(t2-t1)*k/30;
    const A1=lp(p0,p1,t/t1),A2=lp(p1,p2,(t-t1)/(t2-t1)),A3=lp(p2,p3,(t-t2)/(t3-t2));
    const B1=lp(A1,A2,t/t2),B2=lp(A2,A3,(t-t1)/(t3-t1));D.push(lp(B1,B2,(t-t1)/(t2-t1)));BKD.push((p1[2]||0)+((p2[2]||0)-(p1[2]||0))*(k/30))}
}
const cum=[0];for(let i=1;i<=D.length;i++)cum.push(cum[i-1]+dst(D[i-1],D[i%D.length]));
const TL=cum[D.length],N=Math.round(TL/6),ds=TL/N,X=[],Y=[];
for(let i=0,j=0;i<N;i++){const s=i*ds;while(cum[j+1]<s)j++;const u=(s-cum[j])/(cum[j+1]-cum[j]),a=D[j],b=D[(j+1)%D.length];X.push(a[0]+(b[0]-a[0])*u);Y.push(a[1]+(b[1]-a[1])*u)}
const BKA=[];for(let i=0,j=0;i<N;i++){const s=i*ds;while(cum[j+1]<s)j++;const u=(s-cum[j])/(cum[j+1]-cum[j]);BKA.push(BKD[j]+(BKD[(j+1)%BKD.length]-BKD[j])*u)}
const TX=[],TY=[],NX=[],NY=[],AN=[],VT=[];
for(let i=0;i<N;i++){const a=(i+1)%N,b=(i+N-1)%N,dx=X[a]-X[b],dy=Y[a]-Y[b],l=Math.hypot(dx,dy);TX.push(dx/l);TY.push(dy/l);NX.push(-dy/l);NY.push(dx/l);AN.push(Math.atan2(dy,dx))}
for(let i=0;i<N;i++){const k=Math.abs(wr(AN[(i+5)%N]-AN[(i+N-5)%N]))/(10*ds);VT.push(Math.min(135,Math.sqrt(95/Math.max(k,1e-4))))}
for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--){const j=(i+1)%N;VT[i]=Math.min(VT[i],Math.sqrt(VT[j]*VT[j]+2*135*ds))}
// profil tinggi: Monza datar, Eifel Ring bergelombang (periodik supaya lap menyambung)
const HL=[10.4,13.5,16.7,19.7,22.6,25.0,26.8,28.3,29.4,30.3,31.1,31.7,31.7,30.6,28.4,25.1,21.0,16.8,13.1,10.3,8.4,7.3,7.2,7.8,9.1,11.1,13.0,14.7,16.1,17.1,17.5,17.9,18.4,18.9,19.1,19.1,18.9,18.1,16.9,15.3,13.3,11.0,8.8,6.7,4.8,3.2,2.0,1.3,1.0,1.1,1.3,1.6,1.8,2.0,2.2,2.3,2.4,2.5,2.5,2.5,2.5,2.4,2.3,2.2,2.0,1.9,1.7,1.5,1.4,1.2,1.0,0.9,0.7,0.6,0.5,0.4,0.3,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.2,0.5,1.3,2.4,3.7,4.9,5.6,5.5,4.7,3.4,2.1,1.1,0.5,0.2,0.2,0.2,0.2,0.2,0.1,0.1,0.1,0.1,0.1,0.2,0.4,0.7,1.0,1.2,1.3,1.3,1.4,1.4,1.3,1.1,0.9,0.6,0.3,0.2,0.3,0.4,0.5,0.8,1.1,1.5,2.2,3.1,3.6,3.8,3.7,3.1,2.2,1.5,1.0,0.7,0.6,0.5,0.5,0.5,0.5,0.5,0.6,0.7,0.8,0.7,0.6,0.5,0.5,0.5,0.5,0.5,0.4,0.3,0.3,0.3,0.3,0.4,0.6,0.7,0.8,1.0,1.2,1.4,1.6,1.6,1.7,2.0,2.4,3.1,3.8,4.5,5.0,5.3,5.5,5.7,5.9,6.3,7.0,8.2,10.3,13.2,16.1,18.7,20.8,21.8,21.9,21.7,21.4,21.0,20.4,19.4,17.9,15.9,13.5,11.0,8.7,6.9,5.7,4.9,4.5,4.2,4.0,3.7,3.4,3.1,2.8,2.5,2.2,2.1,1.9,1.7,1.5,1.2,1.0,0.7,0.5,0.3,0.2,0.2,0.1,0.1,0.1,0.1,0.1,0.1,0.2,0.2,0.3,0.4,0.5,0.6,0.8,1.2,2.0,3.3,5.1,7.5],LMH=u=>{const f=((u%1)+1)%1*HL.length,i=Math.floor(f),k=f-i;return HL[i%HL.length]*(1-k)+HL[(i+1)%HL.length]*k};   // profil tinggi Le Mans asli (dari AIW)
const H=[];for(let i=0;i<N;i++){const s=i/N*2*Math.PI;H.push(MID==='eifel'?36*Math.sin(3*s+.5)+20*Math.sin(7*s+2)+7*Math.sin(17*s):MID==='alp'?26*Math.sin(2*s+1)+14*Math.sin(5*s+.4)+5*Math.sin(11*s):MID==='bay'?7*Math.sin(2*s):MID==='grand'?60*Math.cos(3*s)+28*Math.cos(7*s)+10*Math.cos(17*s):MID==='sprint'?22*Math.cos(2*s)+10*Math.cos(5*s)+4*Math.cos(11*s):MID==='lemans'?LMH(i/N):MODD?MODH(i/N):MID==='hill1'?45*Math.max(0,Math.sin(3*s))**1.4:MID==='hill2'?34*Math.max(0,Math.sin(4*s+1))+18*Math.max(0,Math.sin(2*s)):MID==='mtn'?Math.sin(s/2)**2*(150+28*Math.sin(9*s)):0)}if(MSC!==1)for(let i=0;i<N;i++)H[i]*=MSC;
// map mod: jalan yang berdekatan/bersilangan (mis. Nordschleife + GP-Strecke) memakai tinggi yang sama supaya tanah tidak berlapis & mobil tidak "terbang" saat nearest-node loncat ke ruas lain
if(MODD){const cs=230,g=new Map(),ov=new Float32Array(N);for(let i=0;i<N;i++){const k=Math.floor(X[i]/cs)+','+Math.floor(Y[i]/cs);let l=g.get(k);if(!l){l=[];g.set(k,l)}l.push(i)}
 const near=i=>{const r=[],cx=Math.floor(X[i]/cs),cy=Math.floor(Y[i]/cs);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=g.get((cx+a)+','+(cy+b));if(l)for(const j of l){const dj=Math.min(Math.abs(i-j),N-Math.abs(i-j));if(dj>45&&Math.abs(H[i]-H[j])>10&&Math.hypot(X[i]-X[j],Y[i]-Y[j])<TW*4)r.push(j)}}return r};
 const nb=[];for(let i=0;i<N;i++){nb.push(near(i));if(nb[i].length)ov[i]=1}
 const box=r=>{const c=H.slice();for(let i=0;i<N;i++){let s=0;for(let k=-r;k<=r;k++)s+=c[(i+k+N)%N];H[i]=s/(2*r+1)}};
 const avg=()=>{const c=H.slice();for(let i=0;i<N;i++)if(nb[i].length){let s=0;for(const j of nb[i])s+=c[j];H[i]=.5*c[i]+.5*s/nb[i].length}};
 const dd=new Int16Array(N).fill(999);for(let r=0;r<3;r++){for(let i=0;i<N;i++)dd[i]=ov[i]?0:Math.min(dd[i],dd[(i+N-1)%N]+1);for(let i=N-1;i>=0;i--)dd[i]=Math.min(dd[i],dd[(i+1)%N]+1)}
 for(let it=0;it<5;it++){for(let k=0;k<4;k++)avg();const A=H.slice();for(let p=0;p<6;p++)box(8);for(let i=0;i<N;i++){const w=Math.max(0,1-dd[i]/90);H[i]=A[i]*(1-w)+H[i]*w}}for(let k=0;k<8;k++)avg();{const A2=H.slice();for(let p=0;p<3;p++)box(4);for(let i=0;i<N;i++){const w=Math.max(0,1-dd[i]/24);H[i]=A2[i]*(1-w)+H[i]*w}}
 for(let i=0;i<N;i++)if(ov[i])H[i]+=.3*i/N;   // selisih kecil supaya dua aspal tidak z-fighting
 for(let p=0;p<120;p++){let ch=0;for(let i=0;i<N;i++){const j=(i+1)%N,d=H[j]-H[i];if(Math.abs(d)>1.5){const e=(Math.abs(d)-1.5)/2*Math.sign(d);H[i]+=e;H[j]-=e;ch=1}}if(!ch)break}   // batasi kemiringan maks ~25% supaya mobil tidak terlempar
 box(2)}
function hxy(px,py,i){let f=((px-X[i])*TX[i]+(py-Y[i])*TY[i])/ds;if(f<0){i=(i+N-1)%N;f+=1}f=Math.max(0,Math.min(1,f));return H[i]+(H[(i+1)%N]-H[i])*f+hb((px-X[i])*NX[i]+(py-Y[i])*NY[i])*BSL[i]}
// jalur pit: sejajar lurus start, di sisi yang lebih lapang
function pitWin(L){const k=8,K=new Float32Array(N);for(let q=0;q<N;q++){const a=(q-k+N)%N,b=(q+k)%N,ax=X[q]-X[a],ay=Y[q]-Y[a],bx=X[b]-X[q],by=Y[b]-Y[q],l=Math.hypot(ax,ay)*Math.hypot(bx,by)*Math.hypot(X[b]-X[a],Y[b]-Y[a]);K[q]=l?Math.abs(2*(ax*by-ay*bx)/l):0}
 const p0=MODD.pi!=null?Math.round(MODD.pi*N)%N:N-70;let best=p0,bm=1e9;for(let S=N-(L-40);S<=N-20;S++){let m=0;for(let d=0;d<L;d+=2)m=Math.max(m,K[(S+d)%N]);const dd=Math.min(Math.abs(S-p0),N-Math.abs(S-p0)),sc=m+dd*2e-6;if(sc<bm){bm=sc;best=S}}return best%N}
const PZL=MODD?184:215,PZS=MODD?pitWin(PZL):N-70,PRM=MODD?18:22,PLC=TW/2+16,SLC=TW/2+30,PL=42,STK=s=>MODD?26+10*s:30+11*s,PST=6,STO=new Array(14).fill(0);   // 14 garasi; stall ke-6 milik pemain   // awal zona, panjang zona, panjang rampa, indeks kotak pit, offset lajur, batas kecepatan
const pz=i=>((i-PZS)%N+N)%N;let PSD=1;
// pagar pemisah trek & jalur pit (di antara rampa masuk dan keluar); mobil yang tidak sedang pit tidak bisa terdorong masuk
if(MODD&&MODD.fa&&!MODD.fs){const sm=a=>{let o=a.slice();const m=o.length;for(let p=0;p<14;p++){const c=o.slice();for(let j=0;j<m;j++)o[j]=(c[(j+m-1)%m]+2*c[j]+c[(j+1)%m])/4}return o.map(v=>Math.max(18,Math.min(60,v)))};MODD.fa=sm(MODD.fa);MODD.fb=sm(MODD.fb);MODD.fs=1}
const WD0=new Float32Array(N),WD1=new Float32Array(N),FD0=new Float32Array(N),FD1=new Float32Array(N),HDK=new Float32Array(N),SN=(TX[0]*NY[0]-TY[0]*NX[0])>0?1:-1;
{const w0=new Float32Array(N),w1=new Float32Array(N);   // jarak pagar tambahan: lega di jalur cepat/sisi luar tikungan, rapat di sisi dalam
  for(let i=0;i<N;i++){const a=(i-10+N)%N,b=(i+10)%N;let d=Math.atan2(Y[b]-Y[i],X[b]-X[i])-Math.atan2(Y[i]-Y[a],X[i]-X[a]);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;HDK[i]=d;
    const f=1/(1+Math.abs(d)*14),nz=.85+.3*(Math.sin(i*.031+1)+.5*Math.sin(i*.0073+2))/1.5,base=(10+100*f)*nz,inn=Math.sign(d)*SN,cu=Math.abs(d)>.1;
    w1[i]=base*(cu?(inn>0?.7:1.35):1);w0[i]=base*(cu?(inn<0?.7:1.35):1)}
  for(let i=0;i<N;i++){let s0=0,s1=0;for(let k=-14;k<=14;k++){const q=(i+k+N)%N;s0+=w0[q];s1+=w1[q]}WD0[i]=s0/29;WD1[i]=s1/29;if(MODD&&MODD.fa){const A=MODD.fa,B=MODD.fb,m2=A.length,u=i/N*m2,k=Math.floor(u),f2=u-k;WD1[i]=((A[k%m2]*(1-f2)+A[(k+1)%m2]*f2-18)/42-.5)*20;WD0[i]=((B[k%m2]*(1-f2)+B[(k+1)%m2]*f2-18)/42-.5)*20}
    const pzi=((i-PZS)%N+N)%N,rm=pzi<PZL?0:pzi<PZL+30?(pzi-PZL)/30:pzi>N-40?(N-pzi)/40:1;if(rm<1){if(PSD>0)WD1[i]*=rm;else WD0[i]*=rm}}}
const FK0=PRM+6,FK1=PZL-PRM-6,FM=TW/2+6,FL=TW/2,fz=i=>{const z=pz(i);return z>=FK0&&z<=FK1},LMX=(i,o,pit)=>{const b=TW/2+30+(o>0?WD1[i]+FD1[i]:WD0[i]+FD0[i]);return o*PSD>0?(!pit&&fz(i)&&o*PSD<FL+8?FL:b+PW[i]):b};
{const cl=sg=>{let m=1e12;for(let k=0;k<PZL;k+=6){const i=(PZS+k)%N,px=X[i]+NX[i]*sg*125,py=Y[i]+NY[i]*sg*125;for(let q=0;q<N;q+=2){const z=pz(q);if(z<PZL+40||z>N-40)continue;m=Math.min(m,Math.hypot(px-X[q],py-Y[q]))}}return m};PSD=cl(1)>=cl(-1)?1:-1;if(MODD&&MODD.ps)PSD=MODD.ps;if(MID==='nascar'){const i=(PZS+PZL/2)%N,cx=X.reduce((a,b)=>a+b)/N,cy=Y.reduce((a,b)=>a+b)/N;PSD=((cx-X[i])*NX[i]+(cy-Y[i])*NY[i])>0?1:-1}}   // NASCAR: pit di sisi dalam (infield)
const PO=new Float32Array(N),PW=new Float32Array(N);
for(let k=0;k<PZL;k++){const i=(PZS+k)%N,t=Math.min(1,k/PRM,(PZL-1-k)/PRM),sm=t*t*(3-2*t);PO[i]=PSD*PLC*sm;PW[i]=14*sm}
const pitRd=(i,o)=>pz(i)<PZL&&Math.abs(o-PO[i])<12;
// kemiringan melintang jalan (dh/do): sisi dalam tikungan lebih rendah. Dikecilkan di zona pit.
const BSL=new Float32Array(N),G0B=50,BE=TW/2+9,hb=o=>Math.max(-BE,Math.min(BE,o));
if(BKD.some(v=>v)){let LS=0;for(let i=0;i<N;i++)LS+=wr(AN[(i+1)%N]-AN[i]);LS=Math.sign(LS);const R0=new Float32Array(N);   // oval: semua tikungan searah, bank tidak boleh berbalik
  for(let i=0;i<N;i++){let m=0;for(let d=-10;d<=10;d++)m+=BKA[(i+d+N)%N];m/=21;const sg=MID==='nascar'?LS:Math.sign(wr(AN[(i+40)%N]-AN[(i+N-40)%N]))||0,z=pz(i);R0[i]=-sg*Math.tan(m*Math.PI/180)}
  for(let i=0;i<N;i++){let m=0;for(let d=-8;d<=8;d++)m+=R0[(i+d+N)%N];BSL[i]=m/17}}
const bkR=(i,a,x,y)=>{if(!BSL[i])return 0;const o=Math.abs((x-X[i])*NX[i]+(y-Y[i])*NY[i]);return Math.max(0,Math.min(1,(BE+6-o)/6))*Math.atan(BSL[i]*(Math.cos(a)*NX[i]+Math.sin(a)*NY[i]))},bkS=i=>BSL[i]/Math.hypot(1,BSL[i]);
const TP=new Path2D();X.forEach((v,i)=>i?TP.lineTo(v,Y[i]):TP.moveTo(v,Y[i]));TP.closePath();
// minimap
const mb=document.createElement('canvas');mb.width=170;mb.height=96;
const mnx=Math.min(...X),mny=Math.min(...Y),ms=Math.min(158/(Math.max(...X)-mnx),84/(Math.max(...Y)-mny));
const mp=(a,b)=>[6+(a-mnx)*ms,6+(b-mny)*ms];
{const b=mb.getContext('2d');b.strokeStyle='#8a8f98';b.lineWidth=3;b.lineJoin='round';b.beginPath();X.forEach((v,i)=>{const q=mp(v,Y[i]);i?b.lineTo(q[0],q[1]):b.moveTo(q[0],q[1])});b.closePath();b.stroke()}
// layar
let W,SH,S,dpr;
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,2,3000);
scene.background=new THREE.Color(0x9ccdf2);scene.fog=new THREE.Fog(0x9ccdf2,260,1500);
const HEMI=new THREE.HemisphereLight(0xffffff,0x556655,.95);scene.add(HEMI);
const dl=new THREE.DirectionalLight(0xffffff,.6);dl.position.set(200,400,100);scene.add(dl);
const C=h=>new THREE.Color(h),TM=[];
// ===== SHOWROOM menu: ruang putih kosong, satu mobil, cahaya merah & biru =====
const SHW=(()=>{const g=new THREE.Group(),fl=new THREE.Mesh(new THREE.CircleGeometry(1400,64).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0xf6f6f8})),
  cv=document.createElement('canvas');cv.width=cv.height=128;{const x=cv.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.45)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,128,128)}
  const GL=new THREE.CanvasTexture(cv),lights=[],meshes=[fl];g.add(fl);
  const bar=(col,x,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(2.6,110,2.6),new THREE.MeshBasicMaterial({color:col,fog:false}));m.position.set(x,55,z);g.add(m);meshes.push(m);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GL,color:col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));sp.scale.set(230,230,1);sp.position.set(x,55,z);g.add(sp);meshes.push(sp);
    const sp2=sp.clone();sp2.scale.set(60,330,1);g.add(sp2);meshes.push(sp2);
    const L=new THREE.PointLight(col,0,520);L.position.set(x*.55,34,z*.55);g.add(L);lights.push(L)};
  bar(0xff2030,-150,-120);bar(0x2a5cff,150,-120);bar(0xff2030,150,170);bar(0x2a5cff,-150,170);
  scene.add(g);meshes.forEach(m=>m.visible=false);return{g,meshes,lights,hid:new Set(),on:0}})();
function showroom(){const S=SHW,want=st==='menu'&&!RPL.on&&pcar,nw=performance.now();
  if(FLT){FEMA+=(Math.min(100,nw-FLT)-FEMA)*.05;if(!LITE&&st==='race'&&FEMA>30&&++FLN>150){LITE=1;try{renderer.setPixelRatio(1);rs()}catch(_){}}else if(FEMA<=30)FLN=0}FLT=nw;   // FPS rendah di balapan -> mode ringan otomatis
  if(LITE)TALL.forEach(m=>m.visible=false);

  if(want){S.on=1;S.g.position.set(pl.x,pcar.position.y-.15,pl.y);S.meshes.forEach(m=>m.visible=true);S.lights.forEach(l=>l.intensity=1.6);
    for(const o of scene.children){if(o===S.g||o===pcar||o.isLight)continue;if(o.visible){o.visible=false;S.hid.add(o)}}
    scene.background.set(0xffffff);scene.fog.color.set(0xffffff);scene.fog.near=420;scene.fog.far=1500;HEMI.intensity=1.05;dl.intensity=.5;pcar.visible=true}
  else if(S.on){S.on=0;S.meshes.forEach(m=>m.visible=false);S.lights.forEach(l=>l.intensity=0);S.hid.forEach(o=>o.visible=true);S.hid.clear()}}
// ===== TEXTURE prosedural: aspal, rumput, kerikil, dinding, daun, kulit pohon =====
/* MAP POLOS: tekstur map hanya warna dasar (isi pertama); semua detail/noise dibuang. Hanya dipakai untuk map, bukan mobil */
const TXC=(w,fn,rx,ry)=>{const c=document.createElement('canvas');c.width=c.height=w;const cx=c.getContext('2d');let flat=0;const DR=new Set(['fillRect','fill','stroke','strokeRect','fillText','strokeText','drawImage','putImageData','clearRect']);
  const px=new Proxy(cx,{get(t,k){const v=t[k];if(typeof v!=='function')return v;return(...a)=>{if(flat&&DR.has(k))return;const r=v.apply(t,a);if(k==='fillRect')flat=1;return r}},set(t,k,v){t[k]=v;return true}});
  fn(px,w);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(rx)t.repeat.set(rx,ry||rx);return t},
  RN=(n,f)=>{for(let q=0;q<n;q++)f(Math.random())},
  TXA=TXC(256,(g,w)=>{g.fillStyle='#e4e4e4';g.fillRect(0,0,w,w);RN(6500,()=>{const v=165+Math.random()*90|0;g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(Math.random()*w,Math.random()*w,1+Math.random()*2,1+Math.random()*2)});g.strokeStyle='rgba(120,120,120,.18)';RN(10,()=>{g.beginPath();g.moveTo(Math.random()*w,Math.random()*w);g.lineTo(Math.random()*w,Math.random()*w);g.stroke()})}),
  TXG=TXC(256,(g,w)=>{g.fillStyle='#dcecd0';g.fillRect(0,0,w,w);RN(2600,()=>{const x=Math.random()*w,y=Math.random()*w,l=Math.random();g.strokeStyle=l<.5?'rgba(120,170,100,.55)':'rgba(255,255,235,.5)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*4,y-3-Math.random()*5);g.stroke()});RN(40,()=>{g.fillStyle='rgba(90,140,80,.18)';g.beginPath();g.arc(Math.random()*w,Math.random()*w,8+Math.random()*16,0,7);g.fill()})}),
  TXS=TXC(256,(g,w)=>{g.fillStyle='#ece6d8';g.fillRect(0,0,w,w);RN(4200,()=>{const v=150+Math.random()*100|0;g.fillStyle='rgb('+v+','+(v-8)+','+(v-24)+')';g.beginPath();g.arc(Math.random()*w,Math.random()*w,.7+Math.random()*1.7,0,7);g.fill()})}),
  TXF=TXC(128,(g,w)=>{g.fillStyle='#2d7d37';g.fillRect(0,0,w,w);const cs=['#1c5f26','#39984a','#2a7a35','#174f20','#4aa857'];RN(520,()=>{g.fillStyle=cs[Math.random()*5|0];g.beginPath();g.ellipse(Math.random()*w,Math.random()*w,2+Math.random()*5,1.5+Math.random()*3,Math.random()*3,0,7);g.fill()})},3,2),
  TXB=TXC(64,(g,w)=>{g.fillStyle='#5e3f25';g.fillRect(0,0,w,w);RN(60,()=>{g.fillStyle=Math.random()<.5?'#47301c':'#7a5634';g.fillRect(Math.random()*w,0,1+Math.random()*3,w)})},1,3),
  MKM=new Map();
const SPU={p:{value:[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]},d:{value:[new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,-1)]},i:{value:[0,0,0]}};
function spPatch(m){m.onBeforeCompile=s=>{s.uniforms.spP=SPU.p;s.uniforms.spD=SPU.d;s.uniforms.spI=SPU.i;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 vWP;uniform vec3 spP[3];uniform vec3 spD[3];uniform float spI[3];\n'+s.fragmentShader.replace(/gl_FragColor\s*=\s*vec4\(\s*outgoingLight,\s*diffuseColor\.a\s*\);/,'float sl=0.;for(int k=0;k<3;k++){if(spI[k]>0.){vec3 Lv=vWP-spP[k];float dd=length(Lv);float cs=dot(Lv/dd,spD[k]);sl+=spI[k]*smoothstep(.8,.985,cs)*(1.-smoothstep(30.,380.,dd))*smoothstep(4.,30.,dd);}}outgoingLight+=diffuseColor.rgb*sl*.42;gl_FragColor=vec4(outgoingLight,diffuseColor.a);')};m.customProgramCacheKey=()=>'spl';m.needsUpdate=true}
function mk(pos,cl,idx,wl){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setIndex(idx);
  const uv=[];for(let q=0;q<pos.length;q+=3)wl?uv.push((pos[q]+pos[q+2])/28,pos[q+1]/7):uv.push(pos[q]/46,pos[q+2]/46);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const r=cl[0],gg=cl[1],b=cl[2],tx=gg>r*1.25&&gg>b*1.25?TXG:(r>.7&&gg>.62&&b<.66&&r-b>.15?TXS:TXA);let mt=MKM.get(tx);
  if(!mt){mt=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,map:tx});spPatch(mt);MKM.set(tx,mt);TM.push(mt)}scene.add(new THREE.Mesh(g,mt))}
function rib(a,b,y,c1,c2){if(BKD.some(v=>v)){const cs=[a,...[-BE,BE].filter(v=>v>a+.01&&v<b-.01),b];if(cs.length>2){for(let q=0;q<cs.length-1;q++)ribS(cs[q],cs[q+1],y,c1,c2);return}}ribS(a,b,y,c1,c2)}
function ribS(a,b,y,c1,c2){const pos=[],cl=[],idx=[],ro=(j,o)=>MODD&&Math.abs(o)>TW/2+3?o*Math.min(1,fnLim(j,o>0?1:-1,1e4)/Math.abs(o)):o;
  for(let i=0;i<=N;i++){const j=i%N,c=c2&&(i>>2)&1?c2:c1,a2=ro(j,a),b2=ro(j,b);
    pos.push(X[j]+NX[j]*a2,y+H[j]+hb(a2)*BSL[j],Y[j]+NY[j]*a2,X[j]+NX[j]*b2,y+H[j]+hb(b2)*BSL[j],Y[j]+NY[j]*b2);cl.push(c.r,c.g,c.b,c.r,c.g,c.b);
    if(i<N){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  mk(pos,cl,idx)}
// ===== PAGAR (guardrail) dengan tiang; bisa penyok saat ditabrak =====
const FWL={},FROW=[0,2.2,4.6];
let FNL=null;function fnLim(j,s,o){if(!FNL){FNL=[new Float32Array(N).fill(150),new Float32Array(N).fill(150)];
 for(let q=0;q<N;q++){const k=8,a=(q-k+N)%N,b=(q+k)%N,ax=X[q]-X[a],ay=Y[q]-Y[a],bx=X[b]-X[q],by=Y[b]-Y[q],cr=ax*by-ay*bx,l=Math.hypot(ax,ay)*Math.hypot(bx,by)*Math.hypot(X[b]-X[a],Y[b]-Y[a]);if(!l)continue;const kp=Math.abs(2*cr/l);if(kp<1e-5)continue;const tx=bx+ax,ty=by+ay,sg=cr>0?1:-1;for(const ss of[1,-1])if(sg*(-ty*NX[q]+tx*NY[q])*ss>0)FNL[ss>0?1:0][q]=Math.min(150,Math.max(TW/2+4,.8/kp))}
 for(let z=0;z<2;z++){const R=FNL[z];let c=R.slice();for(let q=0;q<N;q++){let m=150;for(let d=-6;d<=6;d++)m=Math.min(m,c[(q+d+N)%N]);R[q]=m}c=R.slice();for(let q=0;q<N;q++){let sum=0;for(let d=-6;d<=6;d++)sum+=c[(q+d+N)%N];R[q]=sum/13}}}
 return Math.min(o,FNL[s>0?1:0][j])}
function fpos(j,s){return s*fnLim(j,s,TW/2+36+(s>0?WD1[j]+FD1[j]:WD0[j]+FD0[j]))+(s===PSD?s*PW[j]:0)}
function fenceUpd(s,j0,j1){const F=FWL[s];if(!F)return;
  for(let j=j0;j<=j1;j++){const q=((j%N)+N)%N,o=fpos(q,s),px=X[q]+NX[q]*o,pz=Y[q]+NY[q]*o,y=H[q]+hb(o)*BSL[q];
    for(let r=0;r<3;r++){F.pa.setXYZ(q*3+r,px,y+FROW[r],pz);if(q===0)F.pa.setXYZ(N*3+r,px,y+FROW[r],pz)}
    if(q%3===0){FWL.dm.position.set(px,y+2.6,pz);FWL.dm.rotation.y=Math.atan2(-NY[q],NX[q]);FWL.dm.updateMatrix();F.ps.setMatrixAt(q/3,FWL.dm.matrix)}}
  F.pa.needsUpdate=true;F.ps.instanceMatrix.needsUpdate=true}
function wall(s){FWL.dm=FWL.dm||new THREE.Object3D();const pos=new Float32Array((N+1)*9),cl=[],idx=[],cr=[C(0x6d727a),C(0x9aa0a8),C(0xd2d6dc)],uv=[];
  for(let i=0;i<=N;i++)for(let r=0;r<3;r++){const q=cr[r];cl.push(q.r,q.g,q.b);uv.push(i*.35,FROW[r]/7)}
  for(let i=0;i<N;i++)for(let r=0;r<2;r++){const a=i*3+r,b2=(i+1)*3+r;idx.push(a,b2,a+1,b2,b2+1,a+1)}
  const g=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(pos,3);pa.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',pa);g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const mt=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,map:TXA});TM.push(mt);const m=new THREE.Mesh(g,mt);m.frustumCulled=false;scene.add(m);
  const ps=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,5.2,.9),new THREE.MeshLambertMaterial({color:0x7d838c}),Math.ceil(N/3));ps.frustumCulled=false;scene.add(ps);
  FWL[s]={g,pa,ps};fenceUpd(s,0,N-1)}
function fenceDent(j,s,sev){const A=s>0?FD1:FD0,R=14;for(let k=-R;k<=R;k++){const q=((j+k)%N+N)%N,f=Math.cos(k/R*Math.PI/2);A[q]=Math.min(26,A[q]+sev*f*f)}fenceUpd(s,j-R,j+R)}
function fenceReset(){let any=0;for(let i=0;i<N;i++)if(FD0[i]||FD1[i]){any=1;break}if(!any)return;FD0.fill(0);FD1.fill(0);fenceUpd(-1,0,N-1);fenceUpd(1,0,N-1)}
function fenceHit(c,v){if(v<8)return;const j=near(c.x,c.y,(c.ni!==undefined?c.ni:c.i)||0),o=(c.x-X[j])*NX[j]+(c.y-Y[j])*NY[j];fenceDent(j,o>0?1:-1,Math.min(10,(v-6)*.4))}
{const y=H[0]+.85,cols=14,ww=TW/cols,bk=C(0x15171a),wh=C(0xf4f4f4),pos=[],cl=[],idx=[];   // garis start/finish
  for(let r=0;r<2;r++)for(let c2=0;c2<cols;c2++){const u0=-TW/2+c2*ww,u1=u0+ww,v0=(r-1)*2.4,v1=v0+2.4,col=((r+c2)&1)?bk:wh,b0=pos.length/3;
    [[u0,v0],[u1,v0],[u0,v1],[u1,v1]].forEach(q=>{pos.push(X[0]+NX[0]*q[0]+TX[0]*q[1],y+hb(q[0])*BSL[0],Y[0]+NY[0]*q[0]+TY[0]*q[1]);cl.push(col.r,col.g,col.b)});idx.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2)}
  mk(pos,cl,idx);
  const cv2=document.createElement('canvas');cv2.width=512;cv2.height=64;{const g=cv2.getContext('2d');g.fillStyle='#15171a';g.fillRect(0,0,512,64);g.fillStyle='#fff';g.font='bold 40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('START / FINISH',256,34);for(let i=0;i<16;i++){g.fillStyle=i&1?'#fff':'#15171a';g.fillRect(i*32,0,32,6);g.fillStyle=i&1?'#15171a':'#fff';g.fillRect(i*32,58,32,6)}}
  const tx=new THREE.CanvasTexture(cv2),bm=new THREE.Mesh(new THREE.BoxGeometry(TW+24,6,3),new THREE.MeshBasicMaterial({map:tx}));bm.rotation.y=Math.atan2(-NY[0],NX[0]);bm.position.set(X[0],H[0]+30,Y[0]);scene.add(bm);
  [-1,1].forEach(m=>{const pl2=new THREE.Mesh(new THREE.BoxGeometry(2.6,31,2.6),new THREE.MeshLambertMaterial({color:0x4a4f58}));pl2.position.set(X[0]+NX[0]*m*(TW/2+9),H[0]+15.5,Y[0]+NY[0]*m*(TW/2+9));scene.add(pl2)})}
const GRM=new THREE.MeshBasicMaterial({color:0x2f7a2c}),bx0=Math.min(...X),bx1=Math.max(...X),by0=Math.min(...Y),by1=Math.max(...Y),GSZ=Math.max(9000,bx1-bx0+5000,by1-by0+5000);
spPatch(GRM);{const t=TXG.clone();t.needsUpdate=true;t.repeat.set(GSZ/46,GSZ/46);GRM.map=t}
const gr=new THREE.Mesh(new THREE.PlaneGeometry(GSZ,GSZ),GRM);gr.rotation.x=-Math.PI/2;gr.position.set((bx0+bx1)/2,Math.min(...H.map((v,i)=>v-BE*Math.abs(BSL[i])))-4,(by0+by1)/2);if(!MODD)scene.add(gr);
const RBW=MID==='nascar'?420:MODD?84:290;let TERH=null;
if(MODD){const cell=Math.max(60,Math.ceil(Math.sqrt((bx1-bx0+3800)*(by1-by0+3800)/45000))),gx0=bx0-1900,gy0=by0-1900,nx=Math.ceil((bx1-bx0+3800)/cell)+1,ny=Math.ceil((by1-by0+3800)/cell)+1,hs=140,GG=new Map(),CSn=[];
 for(let i=0;i<N;i+=3){const k=Math.floor(X[i]/hs)*7919+Math.floor(Y[i]/hs);let l=GG.get(k);if(!l){l=[];GG.set(k,l)}l.push(i)}
 for(let i=0;i<N;i+=12)CSn.push(i);
 const hsh=(a,b)=>{const h=Math.sin(a*127.1+b*311.7)*43758.5453;return h-Math.floor(h)},vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return(hsh(xi,yi)*(1-u)+hsh(xi+1,yi)*u)*(1-v)+(hsh(xi,yi+1)*(1-u)+hsh(xi+1,yi+1)*u)*v},fbm=(x,y)=>.55*vn(x,y)+.3*vn(x*2.1+7,y*2.1+3)+.15*vn(x*4.3+1,y*4.3+9),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 const pos=new Float32Array(nx*ny*3),col=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2),T=new Float32Array(nx*ny);
 for(let jy=0;jy<ny;jy++)for(let jx=0;jx<nx;jx++){const x=gx0+jx*cell,y=gy0+jy*cell,cx=Math.floor(x/hs),cy=Math.floor(y/hs);let E=1e9,dm=1e9,hn=0;
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const l=GG.get((cx+a)*7919+(cy+b));if(l)for(const i of l){const d=Math.hypot(x-X[i],y-Y[i]);if(d<dm){dm=d;hn=H[i]}const e=H[i]+(d>RBW?.07*(d-RBW):0);if(e<E)E=e}}
  let w2=0,h2=0,dc=1e18;for(const i of CSn){const d2=(x-X[i])**2+(y-Y[i])**2;if(d2<dc)dc=d2;const w=1/(d2*d2+1e8);w2+=w;h2+=w*H[i]}const hc=h2/w2;if(dm>1e8)dm=Math.sqrt(dc);
  let hb=hc;if(E<1e8){const f=ss(380,640,dm),E2=Math.max(E,hn-.4*Math.max(0,dm-RBW));hb=E2*(1-f)+hc*f}
  const mt=ss(300,1500,dm)*(20+200*Math.pow(fbm(x*.0016,y*.0016),1.6)),ht0=hb-6+mt+10*fbm(x*.01,y*.01)*ss(RBW,300,dm),ht=E<1e8&&dm<500?Math.min(ht0,hn-5+.12*Math.max(0,dm-RBW)+mt+10):ht0,q=jy*nx+jx,sd=1-.3*Math.min(1,mt/180);
  T[q]=ht;pos[q*3]=x;pos[q*3+1]=ht;pos[q*3+2]=y;col[q*3]=col[q*3+1]=col[q*3+2]=sd;uv[q*2]=(x-gx0)/GSZ;uv[q*2+1]=(y-gy0)/GSZ}
 const idx=[];for(let jy=0;jy<ny-1;jy++)for(let jx=0;jx<nx-1;jx++){const q=jy*nx+jx;idx.push(q,q+nx,q+1,q+1,q+nx,q+nx+1)}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(pos,3));gg.setAttribute('color',new THREE.BufferAttribute(col,3));gg.setAttribute('uv',new THREE.BufferAttribute(uv,2));gg.setIndex(idx);
 GRM.vertexColors=true;GRM.side=THREE.DoubleSide;GRM.needsUpdate=true;const tm=new THREE.Mesh(gg,GRM);tm.frustumCulled=false;scene.add(tm);
 TERH=(x,y)=>{const fx=(x-gx0)/cell,fy=(y-gy0)/cell,ix=Math.max(0,Math.min(nx-2,Math.floor(fx))),iy=Math.max(0,Math.min(ny-2,Math.floor(fy))),tx=Math.max(0,Math.min(1,fx-ix)),ty=Math.max(0,Math.min(1,fy-iy)),q=iy*nx+ix;return(T[q]*(1-tx)+T[q+1]*tx)*(1-ty)+(T[q+nx]*(1-tx)+T[q+nx+1]*tx)*ty}}
rib(-RBW,RBW,-.8,C(0x2f7a2c),C(0x2a7027));rib(-(TW/2+36),TW/2+36,0,C(0xcdbb8c));rib(-(TW/2+9),-TW/2,.4,C(0xc8322d),C(0xffffff));rib(TW/2,TW/2+9,.4,C(0xc8322d),C(0xffffff));
rib(-TW/2,TW/2,.4,C(0x3b3e44));rib(-.8,.8,.7,C(0xdddddd),C(0x3b3e44));wall(-1);wall(1);
// jalur pit: aspal, garis tepi, kotak servis hijau, dan gedung garasi
{const pr=(a,b,y,col,k0,k1,fx)=>{const pos=[],cl=[],idx=[];for(let k=k0;k<=k1;k++){const j=(PZS+k)%N,c=fx?PSD*fx:PO[j],q=typeof col==='function'?col(k):col;
    pos.push(X[j]+NX[j]*(c+a),y+H[j]+hb(c+a)*BSL[j],Y[j]+NY[j]*(c+a),X[j]+NX[j]*(c+b),y+H[j]+hb(c+b)*BSL[j],Y[j]+NY[j]*(c+b));cl.push(q.r,q.g,q.b,q.r,q.g,q.b);if(k<k1){const w=(k-k0)*2;idx.push(w,w+1,w+2,w+1,w+3,w+2)}}mk(pos,cl,idx)},
  pv=(o,y0,y1,col,k0,k1)=>{const pos=[],cl=[],idx=[];for(let k=k0;k<=k1;k++){const j=(PZS+k)%N,q=col(k),px=X[j]+NX[j]*PSD*o,pz2=Y[j]+NY[j]*PSD*o;pos.push(px,y0+H[j]+hb(PSD*o)*BSL[j],pz2,px,y1+H[j]+hb(PSD*o)*BSL[j],pz2);cl.push(q.r,q.g,q.b,q.r,q.g,q.b);if(k<k1){const w=(k-k0)*2;idx.push(w,w+1,w+2,w+1,w+3,w+2)}}mk(pos,cl,idx,1)};
  pr(-8,8,.5,C(0xe8e8e8),0,PZL-1);pr(-6.6,6.6,.55,C(0x55595f),0,PZL-1);
  pr(-7.5,7.5,.5,C(0xe8e8e8),24,PZL-25,SLC);pr(-6.6,6.6,.55,C(0x4b4f55),24,PZL-25,SLC);pr(-7,7,.5,C(0x6a6e75),24,PZL-25,SLC+13.5);
  for(let q=0;q<14;q++){const k=STK(q);pr(-5.4,5.4,.62,q===PST?C(0x19c45f):C(q&1?0xc8322d:0x2e86de),k-5,k+5,SLC)}
  pv(82,0,14,k=>(k>>3)&1?C(0x6b7a8f):C(0x4b586b),PRM,PZL-PRM);pr(-13,13,14,C(0xd9d9d9),PRM,PZL-PRM,95);
  pv(FM,0,3.4,k=>(k>>2)&1?C(0xe8e8e8):C(0xc8322d),FK0,FK1);pr(-.7,.7,3.4,C(0xf2f2f2),FK0,FK1,FM)}
// ===== geometri gabungan (vertex color) untuk kru pit & garasi =====
const GU_C=new THREE.CylinderGeometry(1,1,1,10),GU_S=new THREE.SphereGeometry(1,14,10),GU_B=new THREE.BoxGeometry(1,1,1),MVM=new THREE.MeshPhongMaterial({vertexColors:true,shininess:35,specular:0x222222}),Q_=new THREE.Quaternion(),E_=new THREE.Euler(),V_=new THREE.Vector3(),S_=new THREE.Vector3();
function pmat(x,y,z,sx,sy,sz,rx,ry,rz){E_.set(rx||0,ry||0,rz||0);Q_.setFromEuler(E_);return new THREE.Matrix4().compose(V_.set(x,y,z),Q_,S_.set(sx,sy,sz))}
function gmerge(parts){const pos=[],nor=[],col=[],idx=[],v=new THREE.Vector3(),c=new THREE.Color();let off=0;
  for(const[g,m,hex]of parts){const p=g.attributes.position,n=g.attributes.normal,ix=g.index,nm=new THREE.Matrix3().getNormalMatrix(m);c.setHex(hex);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);col.push(c.r,c.g,c.b)}
    if(ix)for(let i=0;i<ix.count;i++)idx.push(ix.getX(i)+off);else for(let i=0;i<p.count;i++)idx.push(i+off);off+=p.count}
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setAttribute('color',new THREE.Float32BufferAttribute(col,3));r.setIndex(idx);return r}
// garasi pit: bukaan pintu, papan tim, tiang, lampu, tumpukan ban & kereta alat di depan tiap bay
{const P=[],at=(j,o,a)=>[X[j]+NX[j]*PSD*o+TX[j]*a,Y[j]+NY[j]*PSD*o+TY[j]*a],
  bx=(j,o,a,sx,sy,sz,y0,hex)=>{const p=at(j,o,a);P.push([GU_B,pmat(p[0],H[j]+y0+sy/2,p[1],sx,sy,sz,0,Math.atan2(-TY[j],TX[j]),0),hex])},
  cy=(j,o,a,r,h,y0,hex)=>{const p=at(j,o,a);P.push([GU_C,pmat(p[0],H[j]+y0+h/2,p[1],r,h,r),hex])},
  fig=(j,o,a,hex,sit)=>{const p=at(j,o,a);P.push([GU_S,pmat(p[0],H[j]+(sit?3.7:4.7),p[1],.5,.55,.5),0xe0b896]);bx(j,o,a,1.3,sit?1.7:2.2,.8,sit?1.5:2,hex);
    if(sit){cy(j,o-.9,a,.8,1.2,.3,0x6a6e75);bx(j,o+.9,a-.3,.45,.5,1.6,1.3,0x23272e);bx(j,o+.9,a+.3,.45,.5,1.6,1.3,0x23272e)}else{bx(j,o,a-.35,.5,2,.5,.3,0x23272e);bx(j,o,a+.35,.5,2,.5,.3,0x23272e)}};
  for(let q=0;q<14;q++){const j=(PZS+STK(q))%N,own=q===PST,tc=own?0x19c45f:(q&1?0xc8322d:0x2e86de);
    // garasi terbuka: dinding belakang, lantai, dinding samping, plafon + lampu, TV, meja kerja, lemari alat, dan crew santai (nonton TV)
    bx(j,81.3,0,10.4,8.6,.4,.3,0x3a3f48);bx(j,79,0,10.4,.2,5,.2,0x2b2f36);for(const sd of[-5.1,5.1])bx(j,79,sd,.4,8.6,5,.3,0xcfd4dc);
    bx(j,79,0,10.8,.35,5,8.6,0xdfe3ea);bx(j,79,0,8,.12,.8,8.45,0xfff1c4);bx(j,79,0,8,.12,.8,8.45,0xfff1c4);
    bx(j,81,-3,3.4,2.1,.25,4.6,0x0a0c10);bx(j,80.85,-3,3,1.7,.08,4.8,own?0x19c45f:0x2e86de);
    bx(j,80.2,3.4,3.6,1.1,1.4,.3,0x6a6e75);bx(j,80.5,4.5,1.2,1.7,1,1.4,0xc8322d);bx(j,80.4,3,1.4,.4,.6,1.4,0xbfc5ce);
    [[80.2,-1.2,0],[79.4,.9,1],[80.3,2,0]].slice(0,own?2:3).forEach((c,i)=>fig(j,c[0],c[1],tc,(q+i)&1?1:c[2]));bx(j,81.3,0,11.8,.7,1,8.9,0xdfe3ea);bx(j,81.2,0,11.8,2.4,.9,9.6,tc);
    bx(j,81,-5.9,.9,12,1.7,0,0xbfc5ce);bx(j,81,5.9,.9,12,1.7,0,0xbfc5ce);bx(j,80.9,0,8,.25,.5,12.4,0xfff1c4);
    for(const a of[-3.2,3.2])for(let u=0;u<4;u++){cy(j,76,a,1.9,1.1,u*1.15,0x1a1b1f);cy(j,76,a,1.25,1.15,u*1.15,0x8b909a)}
    bx(j,72,0,4,2.6,2.2,.4,0xc8322d);bx(j,72,0,4.3,.35,2.5,3,0x555b66)}
  const gg=gmerge(P),m=new THREE.Mesh(gg,MVM);m.frustumCulled=false;scene.add(m)}
// pohon taman Monza
const LOWD=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4,TALL=[];let LITE=0,FEMA=16,FLT=0,FLN=0;
{const TCN=Math.round(Math.min(3200,Math.round(TL/8.2))*(LOWD?.45:1)),TG=new Map(),tk=(a,b)=>a*100003+b;X.forEach((v,i)=>{const kk=tk(Math.floor(v/100),Math.floor(Y[i]/100));(TG.get(kk)||TG.set(kk,[]).get(kk)).push(i)});
  const nearTrk=(px,pz)=>{const cx=Math.floor(px/100),cy=Math.floor(pz/100);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=TG.get(tk(cx+a,cy+b));if(l)for(const q of l)if((X[q]-px)**2+(Y[q]-pz)**2<(TW/2+48)**2)return true}return false};
  const FOL=new THREE.MeshLambertMaterial({map:TXF}),tr=new THREE.InstancedMesh(new THREE.ConeGeometry(11,34,9),FOL,TCN),tr2=new THREE.InstancedMesh(new THREE.ConeGeometry(8,26,9),FOL,TCN),trk=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.7,2.5,14,8),new THREE.MeshLambertMaterial({map:TXB}),TCN),dm=new THREE.Object3D();let k=0;
  for(let t=0;k<TCN&&t<TCN*7;t++){const j=Math.floor(Math.random()*N),sg2=Math.random()<.5?-1:1,o=sg2*(TW/2+36+(sg2>0?WD1[j]:WD0[j])+12+Math.random()*80),px=X[j]+NX[j]*o,pz=Y[j]+NY[j]*o;
    if(nearTrk(px,pz))continue;if(((j-PZS)%N+N)%N<PZL+20&&PSD*o>0)continue;const gy=(TERH&&Math.abs(o)>RBW-6)?TERH(px,pz):H[j]+hb(o)*BSL[j],sc=.8+Math.random()*.55;dm.rotation.y=Math.random()*6.28;dm.scale.setScalar(sc);
    dm.position.set(px,gy+7*sc,pz);dm.updateMatrix();trk.setMatrixAt(k,dm.matrix);dm.position.y=gy+31*sc;dm.updateMatrix();tr.setMatrixAt(k,dm.matrix);dm.position.y=gy+39*sc;dm.updateMatrix();tr2.setMatrixAt(k++,dm.matrix)}
  tr.count=tr2.count=trk.count=k;scene.add(tr,tr2,trk);
  // pohon panjang (tinggi, ramping) dalam jumlah banyak
  const TT=Math.round(Math.min(5000,Math.round(TL/4.5))*(LOWD?.35:1)),t1=new THREE.InstancedMesh(new THREE.ConeGeometry(7,78,8),FOL,TT),t2=new THREE.InstancedMesh(new THREE.ConeGeometry(5.2,54,8),FOL,TT),tkk=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5,2.3,38,7),new THREE.MeshLambertMaterial({map:TXB}),TT);let k2=0;
  for(let t=0;k2<TT&&t<TT*8;t++){const j=Math.floor(Math.random()*N),sg2=Math.random()<.5?-1:1,o=sg2*(TW/2+36+(sg2>0?WD1[j]:WD0[j])+14+Math.random()*90),px=X[j]+NX[j]*o,pz=Y[j]+NY[j]*o;
    if(nearTrk(px,pz))continue;if(((j-PZS)%N+N)%N<PZL+20&&PSD*o>0)continue;const gy=(TERH&&Math.abs(o)>RBW-6)?TERH(px,pz):H[j]+hb(o)*BSL[j],sc=.9+Math.random()*.8;dm.rotation.y=Math.random()*6.28;dm.scale.setScalar(sc);
    dm.position.set(px,gy+19*sc,pz);dm.updateMatrix();tkk.setMatrixAt(k2,dm.matrix);dm.position.y=gy+63*sc;dm.updateMatrix();t1.setMatrixAt(k2,dm.matrix);dm.position.y=gy+83*sc;dm.updateMatrix();t2.setMatrixAt(k2++,dm.matrix)}
  t1.count=t2.count=tkk.count=k2;scene.add(t1,t2,tkk);TALL.push(t1,t2,tkk)}
const box=(g,w,h,d,px,py,pz,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c}));m.position.set(px,py,pz);g.add(m)};
{const g=new THREE.Group();box(g,8,.2,TW,0,.6,0,0xffffff);box(g,4,30,4,0,15,-(TW/2+3),0x222222);box(g,4,30,4,0,15,TW/2+3,0x222222);box(g,6,5,TW+10,0,30,0,0x00a99d);g.position.set(X[0],H[0],Y[0]);g.rotation.y=-AN[0];scene.add(g)}
// mobil AMG GT3: bodi hasil ekstrusi profil samping, kaca, sayap, lampu, roda berputar
let FD=.016,NL=0,tod=.3;
var GFX=null,GFXD={poly:'Gaya low-poly asli, paling ringan.',low:'Bayangan dinamis mengikuti matahari/bulan, ada matahari dan bulan di langit.',med:'Bayangan siluet mobil, awan, langit gradasi pagi-siang-sore-malam, matahari/bulan terbit-terbenam, dan pantulan langit di bodi mobil.',high:'Semua fitur Medium + bloom, pantulan lebih tajam, lens flare matahari, dan cahaya bulan.'};
const PH=(c,e,s)=>new THREE.MeshPhongMaterial({color:c,shininess:s||90,specular:0x777777,emissive:e||0}),
  bm=(g,w,h,d,px,py,pz,m,rx)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(px,py,pz);if(rx)o.rotation.x=rx;g.add(o);return o},
  tireG=new THREE.CylinderGeometry(3.6,3.6,3.4,16).rotateZ(Math.PI/2),rimG=new THREE.CylinderGeometry(2.6,2.6,3.5,14).rotateZ(Math.PI/2),spG=new THREE.BoxGeometry(3.6,.55,5.2),
  tireM=PH(0x141414,0,20),rimM=PH(0xc8ccd2,0,120),dkM=PH(0x15171a,0,40),hlM=PH(0xffffee,0xffffcc);
function ext(pts,w,mat,tp){
  const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);
  pts.slice(1).forEach(p=>p.length>2?s.quadraticCurveTo(p[0],p[1],p[2],p[3]):s.lineTo(p[0],p[1]));
  const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelThickness:1,bevelSize:.6,bevelSegments:3,curveSegments:10});
  g.translate(0,0,-w/2);g.rotateY(Math.PI/2);
  if(tp){const a=g.attributes.position;for(let i=0;i<a.count;i++){const z=a.getZ(i);a.setX(i,a.getX(i)*(z<-6?.76+.24*Math.max(0,(z+18)/12):z>12?1-.12*(z-12)/6:1))}}
  g.computeVertexNormals();return new THREE.Mesh(g,mat)}
function nt(n){const c=document.createElement('canvas');c.width=c.height=64;const t=c.getContext('2d');t.fillStyle='#fff';t.beginPath();t.arc(32,32,30,0,7);t.fill();t.fillStyle='#111';t.font='bold 36px sans-serif';t.textAlign='center';t.textBaseline='middle';t.fillText(n,32,35);return new THREE.CanvasTexture(c)}
function mkCarOld(col,ac,num){
  const g=new THREE.Group(),body=PH(col,0,110),acc=PH(ac,0,90),glass=PH(0x0c1218,0,140),tl=PH(0x330000,0xff1010),
    pm=new THREE.MeshBasicMaterial({map:nt(num),transparent:true}),pg=new THREE.PlaneGeometry(3.6,3.6);
  g.rotation.order='YXZ';
  g.add(ext([[16,2.2],[16.8,2.9,16.2,3.3],[5,4.6],[-14,4.9],[-16,4.5],[-16,2.2]],11.5,body,1));
  g.add(ext([[5,4.8],[1.5,7],[-.5,8.2],[-6,8.3],[-11,6.8],[-14,4.8]],8.6,glass));
  bm(g,8.4,.45,5.6,0,8.9,3.3,body);
  const rf=new THREE.Mesh(pg,pm);rf.rotation.x=-Math.PI/2;rf.position.set(0,9.16,3.3);g.add(rf);
  [-1,1].forEach(s=>{
    bm(g,.25,.8,19,s*6.85,3.3,1.5,acc);bm(g,.5,.9,20,s*6.2,1.9,0,dkM);
    const p=new THREE.Mesh(pg,pm);p.position.set(s*6.9,3.5,3.5);p.rotation.y=s*Math.PI/2;g.add(p);
    bm(g,.4,3,3.8,s*8,9.4,14.6,dkM);bm(g,.8,4,1.4,s*4.4,7.7,14.6,dkM);bm(g,2.6,.7,.5,s*4.6,3.7,-16.2,hlM)});
  bm(g,16,.5,3.4,0,9.6,14.6,dkM);bm(g,16,.2,.7,0,9.9,13.3,acc);   // sayap belakang
  bm(g,12,1.4,3.2,0,2.5,16,dkM,-.25);bm(g,13,.5,2.6,0,1.5,-16.5,dkM);bm(g,4.4,1.4,.5,0,2.9,-16.7,dkM);
  bm(g,10.5,.6,.4,0,4.6,16.8,tl);
  const sd=new THREE.Mesh(new THREE.PlaneGeometry(17,38),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sd.rotation.x=-Math.PI/2;sd.position.y=.35;g.userData.sd=sd;g.add(sd);
  g.userData.wh=[];
  [[-6.5,-10.5],[6.5,-10.5],[-6.5,10.5],[6.5,10.5]].forEach(p=>{
    const w=new THREE.Group(),sp=new THREE.Group();w.position.set(p[0],3,p[1]);
    sp.add(new THREE.Mesh(tireG,tireM),new THREE.Mesh(rimG,rimM));
    for(let k=0;k<3;k++){const s=new THREE.Mesh(spG,dkM);s.rotation.x=k*Math.PI/3;sp.add(s)}
    w.add(sp);g.add(w);g.userData.wh.push([w,sp])});
  g.userData.tl=tl;g.userData.bd=body;g.userData.ac=acc;return g}
function anim(m,v,de,br,pt,ro,nr=true){const u=m.userData;u.sp=(u.sp||0)+v*FD/3;
  if(u.dw){u.dm.visible=nr;u.dw.visible=!nr;if(u.bG)u.bG.visible=nr;if(u.int)u.int.visible=nr}
  if(u.bk){const t=Math.max(-1.05,Math.min(1.05,-Math.atan(ro*32.5)));u.ln=(u.ln||0)+(t-(u.ln||0))*.2;ro=u.ln}
  u.wh.forEach((w,i)=>{if(u.bk)w[1].visible=!(u.cw&&u.cw[i]);else w[0].visible=nr&&!(u.lw&&u.lw[i])&&!(u.cw&&u.cw[i]);w[1].rotation.x=-u.sp;if(i<(u.bk?1:2))w[0].rotation.y=-de});
  {const lo=lOn(u);u.tl.emissiveIntensity=(lo?1.5:.35+NL*.6)+br*2.2;if(typeof tailGlow==='function')tailGlow(m,u,lo,br)}if(u.lt){const on=lOn(u),fo=!!u.fo;u.lt[0].visible=on&&!u.hlx;if(u.lt[0].material===HLM||u.lt[0].material===HLF)u.lt[0].material=fo?HLF:HLM;u.lt[1].visible=on&&nr&&!u.hlx;for(let q=2;q<u.lt.length;q++){const b=u.lt[q];b.visible=on&&nr&&!u.hlx;b.material=fo?BEAMF:BEAMM}}m.rotation.x=pt;m.rotation.z=ro}
// ===== 6 model mobil GT3: geometri digabung per bagian supaya ringan untuk 23 mobil =====
const SP=[
{n:'Mercedes-AMG GT3',w:11.5,bp:[[16,2.2],[16.8,2.9,16.2,3.3],[5,4.6],[-14,4.9],[-16,4.5],[-16,2.2]],cp:[[5,4.8],[1.5,7],[-.5,8.2],[-6,8.3],[-11,6.8],[-14,4.8]],wg:[16,9.6,14.6],gr:0,c:0xc9ced4,a:0x00d2be},
{n:'Audi R8 LMS',w:11.4,bp:[[15.5,2.2],[16.2,2.8,15.6,3.2],[8,4.4],[-14,5],[-15.8,4.6],[-15.8,2.2]],cp:[[9,4.6],[5,7.2],[2,8.2],[-4,8.3],[-9,7.4],[-13,5]],wg:[16.5,9.8,14.8],gr:1,c:0xc0392b,a:0x111111},
{n:'BMW M4 GT3',w:11.5,bp:[[16.2,2.2],[16.8,3,16.2,3.4],[7,4.7],[-14.5,4.9],[-16,4.6],[-16,2.2]],cp:[[4,4.8],[1,7.4],[-1,8.6],[-8,8.7],[-12,7.6],[-14.5,4.9]],wg:[15.5,9.6,14.4],gr:2,c:0x2e86de,a:0xd22030},
{n:'Lexus RC F GT3',w:11.5,bp:[[16.4,2.2],[16.9,3.1,16.4,3.6],[6,4.9],[-14.5,5],[-16,4.7],[-16,2.2]],cp:[[3.5,5],[.5,7.3],[-1.5,8.4],[-8,8.5],[-12.5,7],[-14.5,5]],wg:[15.5,9.4,14.5],gr:3,c:0xf2f2f2,a:0xc0392b},
{n:'Porsche 911 GT3 R',w:11.8,bp:[[15.4,2.2],[16.4,3,15.8,3.6],[10,4.5],[-14,5.1],[-15.8,4.7],[-15.8,2.2]],cp:[[7,4.6],[3,7.3],[0,8.4],[-5,8.4],[-12,6.4],[-14.5,5.1]],wg:[17,10.4,14.4],gr:4,c:0xf5c518,a:0x111111},
{n:'McLaren 720S GT3',w:12,bp:[[16,2.2],[16.8,2.7,16.1,3],[9,4],[-14,4.8],[-16,4.4],[-16,2.2]],cp:[[8,4.2],[4,6.6],[0,7.6],[-6,7.7],[-11,6.2],[-14,4.8]],wg:[16,9.2,14.8],gr:5,c:0xe67e22,a:0x111111}];
const GR=[[[4.4,1.4,0,2.9]],[[6,2.2,0,3]],[[2.6,1.8,-2.2,3.1],[2.6,1.8,2.2,3.1]],[[5.5,1.2,0,2.6],[3,1.3,0,3.8]],[[3,1,0,2.4]],[[2,1.6,-4.2,3],[2,1.6,4.2,3]]];
// ===== desain tiap mobil dibuat berbeda, mengikuti siluet dan ciri khas foto acuan (warna saja, bukan livery) =====
// daftar bagian tambahan: [lebar,tinggi,dalam,x,y,z,warna] atau ['c',radius,panjang,x,y,z,warna]; warna: 0 cat,1 aksen,2 gelap,3 hitam,4 lampu,5 merah,6 perak,8 amber
// m: kiri-kanan ikut menyempit di moncong | nn: kiri-kanan tanpa penyempitan | fx,fm: relatif terhadap ujung moncong
const SPQ=[
{"w":14,"mc":0,"tl":2,"hd":7.8,"sp":14.2,"bp":[[19.5,1.4],[19.4,3.6],[19.1,4.8],[17.6,6],[13.9,7],[8.2,7.3],[4.1,7.6],[-16.1,7.8],[-19.1,7.5],[-20.4,6.8],[-20.9,5.7],[-20.9,1.4]],"cp":[[4.1,7.6],[1.1,9.2],[-1.9,10.8],[-7.9,10.6],[-12.4,9],[-16.1,7.8]],"wf":-12.4,"wr":12.4,"wg":[14.5,11.5,20.9,1],"nf":-20.35,"fx":[[7.2,1.9,0.5,0,3.4,0.95,3],[9,0.9,0.5,0,2,0.95,3],[0.3,1.7,0.25,-2.85,3.4,0.8,6],[0.3,1.7,0.25,-1.9,3.4,0.8,6],[0.3,1.7,0.25,-0.95,3.4,0.8,6],[0.3,1.7,0.25,0,3.4,0.8,6],[0.3,1.7,0.25,0.95,3.4,0.8,6],[0.3,1.7,0.25,1.9,3.4,0.8,6],[0.3,1.7,0.25,2.85,3.4,0.8,6],["c",0.6,0.3,0,3.4,0.55,6]],"fm":[[3.8,0.8,0.5,4.8,5.15,0.95,4],[1.2,0.9,0.5,5.7,2.5,0.95,4],[0.3,1.5,2.6,6.5,2.5,2.2,1]],"x":[[3.6,0.45,6,0,7.45,-12,0],[2.4,0.1,3.4,0,7.72,-11.6,2],[10.5,2.8,0.5,0,3.6,20.2,3],[0.3,1.5,2.6,-3.8,2,19.2,3],[0.3,1.5,2.6,-1.9,2,19.2,3],[0.3,1.5,2.6,0,2,19.2,3],[0.3,1.5,2.6,1.9,2,19.2,3],[0.3,1.5,2.6,3.8,2,19.2,3],[1,0.12,5,-2.3,7,-14.6,1],[1,0.12,4,-2.3,7.5,-9.8,1],[1,0.12,5,2.3,7,-14.6,1],[1,0.12,4,2.3,7.5,-9.8,1]],"nn":[[2.4,0.7,7.6,7.2,6.5,-12.4,0],[2.8,0.9,8.2,7.3,6.5,12.4,0],[0.3,2.2,4.2,8.15,5,-8.4,3],[0.3,1.6,3,8.15,3.2,7.4,3]],"c":6449005,"a":15774720},
{"w":14.2,"mc":0,"tl":2,"hd":8.0,"sp":14.4,"bp":[[20.8,1.2],[21.2,2.7],[20.9,4.5,19.5,5.1],[15.2,6.3],[10.8,7.2],[8.3,7.7],[-5,8.0],[-13,7.9],[-17.2,8.0],[-19.5,7.9,-19.4,5.6],[-19.2,2.0],[-18.9,1.3]],"cp":[[8.3,7.7],[4.6,9.5],[1.8,10.4],[-3.4,10.4],[-8.4,9.3],[-12.8,7.9]],"wf":-13.3,"wr":13.3,"wg":[15,11.3,19,1],"nf":-21.7,"x":[[9.5,3,0.5,0,3.6,19.1,3],[10.5,0.22,0.35,0,2.3,19.3,5],[0.3,1.4,2.6,-4.8,1.9,18.3,3],[0.3,1.4,2.6,-3.2,1.9,18.3,3],[0.3,1.4,2.6,-1.6,1.9,18.3,3],[0.3,1.4,2.6,0.0,1.9,18.3,3],[0.3,1.4,2.6,1.6,1.9,18.3,3],[0.3,1.4,2.6,3.2,1.9,18.3,3],[0.3,1.4,2.6,4.8,1.9,18.3,3],[1.5,0.9,3.2,0,11.55,0.6,3],[1.3,0.7,0.3,0,11.5,-1.1,2],[2.6,0.12,0.9,0,10.75,-1.2,6]],"nn":[[0.3,4.6,7.8,8.15,4.5,5.5,3],[0.3,0.9,7.8,8.17,6.9,5.5,1],[2.4,0.8,7.6,7.2,6.8,-13.3,0],[3.4,1.1,9,7.5,6.5,13.3,0],[0.3,2.2,0.35,8.15,6.0,-9.0,3],[0.3,2.2,0.35,8.15,6.0,-8.2,3],[0.3,2.2,0.35,8.15,6.0,-7.4,3]],"c":14014684,"a":14693163,"fc":[[10.2,0.9,0.75,0,4.45,0.4,3,0,0],[9.4,0.9,0.75,0,3.55,0.4,3,0,0],[8.4,0.9,0.75,0,2.65,0.4,3,0,0],[6.8,0.7,0.75,0,1.95,0.4,3,0,0],[10.8,0.26,0.9,0,4.98,0.55,6,0,0],[6.8,0.26,0.9,0,1.62,0.55,6,0,0],[0.26,0.95,0.9,5.3,4.45,0.55,6,0,1],[0.26,0.95,0.9,4.9,3.55,0.55,6,0,1],[0.26,0.95,0.9,4.5,2.65,0.55,6,0,1],[0.26,0.7,0.9,3.6,1.95,0.55,6,0,1],[0.12,3.3,0.3,-3.6,3.3,0.62,2,0,0],[0.12,3.3,0.3,-2.4,3.3,0.62,2,0,0],[0.12,3.3,0.3,-1.2,3.3,0.62,2,0,0],[0.12,3.3,0.3,0,3.3,0.62,2,0,0],[0.12,3.3,0.3,1.2,3.3,0.62,2,0,0],[0.12,3.3,0.3,2.4,3.3,0.62,2,0,0],[0.12,3.3,0.3,3.6,3.3,0.62,2,0,0],["c",0.42,0.3,-1.35,5.35,0.7,6,0,0],["c",0.42,0.3,-0.45,5.35,0.7,6,0,0],["c",0.42,0.3,0.45,5.35,0.7,6,0,0],["c",0.42,0.3,1.35,5.35,0.7,6,0,0],[4.4,1.0,0.6,6.2,5.0,0.2,3,"s",1],[4.1,0.36,0.5,6.3,5.25,0.45,4,"s",1],[0.6,1.1,0.45,8.1,4.9,0.45,4,"s",1],[3.6,0.1,0.4,6.0,4.65,0.5,1,"s",1],[2.8,1.6,0.7,6.8,2.5,0.3,3,0,1],[2.5,0.1,0.3,6.8,2.1,0.55,2,0,1],[2.5,0.1,0.3,6.8,2.55,0.55,2,0,1],[2.5,0.1,0.3,6.8,3.0,0.55,2,0,1],[2.4,0.14,1.0,7.6,1.75,0.7,1,0,1],[14.0,0.24,0.9,0,1.4,1.1,1,0,0]],"hc":[[3.2,0.14,5.2,0,-12.5,0,3,0,0],[3.0,0.14,0.3,0,-14.6,0.06,2,0,0],[3.0,0.14,0.3,0,-13.5,0.06,2,0,0],[3.0,0.14,0.3,0,-12.4,0.06,2,0,0],[3.0,0.14,0.3,0,-11.3,0.06,2,0,0],[3.0,0.14,0.3,0,-10.2,0.06,2,0,0],[1.2,0.12,3.6,4.0,-11.5,0,1,0,1],[0.5,0.1,8.0,0,-12.0,0.02,1,0,0]]},
{"w":14,"mc":0,"tl":2,"hd":7.3,"sp":14.4,"bp":[[18.8,1],[18.9,2.8],[18.8,4.4],[18.4,5.4],[16.7,6.2],[12.1,7],[7.5,7.2],[5.1,7.5],[-16,7.6],[-18.5,7.3],[-19.7,6.9],[-20,5.9],[-20.5,2.8],[-20.2,1.1]],"cp":[[5.1,7.5],[2,9],[-1.7,10.4],[-6.5,10.3],[-11.1,9.1],[-16,7.6]],"wf":-12.7,"wr":12.7,"wg":[15.2,10.4,20.8,1],"nf":-19.65,"x":[[11,3,0.5,0,3.4,19.6,3],[0.4,4.2,5.2,-7.6,10.4,20.8,3],[0.4,4.2,5.2,7.6,10.4,20.8,3],[0.3,1.6,2.8,-5.4,1.9,18.8,3],[0.3,1.6,2.8,-3.6,1.9,18.8,3],[0.3,1.6,2.8,-1.8,1.9,18.8,3],[0.3,1.6,2.8,0,1.9,18.8,3],[0.3,1.6,2.8,1.8,1.9,18.8,3],[0.3,1.6,2.8,3.6,1.9,18.8,3],[0.3,1.6,2.8,5.4,1.9,18.8,3]],"nn":[[2.8,1,8.4,7.3,6.5,-12.7,0],[3,1.2,8.8,7.4,6.4,12.7,0],[0.3,2.4,2.2,8.15,5.4,-8.6,3],[0.3,2.2,1.2,8.15,5.2,5.6,3]],"c":2895926,"a":15120384,"fc":[[3.5,3.9,0.8,-2.1,3.6,0.4,3,0,0],[3.5,3.9,0.8,2.1,3.6,0.4,3,0,0],[8.5,0.28,0.9,0,5.62,0.5,2,0,0],[8.5,0.28,0.9,0,1.62,0.5,2,0,0],[0.6,4.0,0.9,0,3.62,0.5,2,0,0],[0.28,4.0,0.9,4.0,3.62,0.5,2,0,1],[0.12,3.4,0.3,0.9,3.62,0.65,2,0,1],[0.12,3.4,0.3,1.5,3.62,0.65,2,0,1],[0.12,3.4,0.3,2.1,3.62,0.65,2,0,1],[0.12,3.4,0.3,2.7,3.62,0.65,2,0,1],[0.12,3.4,0.3,3.3,3.62,0.65,2,0,1],[1.9,1.1,0.6,5.15,4.95,0.2,3,"s",1],[1.7,0.16,0.5,5.15,5.35,0.45,8,"s",1],[1.5,0.4,0.5,5.15,4.75,0.45,4,"s",1],[1.4,2.2,0.6,5.45,2.5,0.25,3,0,1],[1.2,0.1,0.3,5.45,1.9,0.5,2,0,1],[1.2,0.1,0.3,5.45,2.4,0.5,2,0,1],[1.2,0.1,0.3,5.45,2.9,0.5,2,0,1],[1.2,0.1,0.3,5.45,3.4,0.5,2,0,1],[1.2,0.18,0.4,0,2.0,0.7,5,0,0],[13.0,0.2,0.4,0,1.5,0.85,1,0,0]],"hc":[[4.4,0.14,6.0,0,-12.0,0,3,0,0],[4.2,0.14,0.3,0,-14.2,0.06,2,0,0],[4.2,0.14,0.3,0,-13.2,0.06,2,0,0],[4.2,0.14,0.3,0,-12.2,0.06,2,0,0],[4.2,0.14,0.3,0,-11.2,0.06,2,0,0],[4.2,0.14,0.3,0,-10.2,0.06,2,0,0],[4.2,0.14,0.3,0,-9.2,0.06,2,0,0],[1.8,0.16,3.2,3.4,-14.0,0,3,0,1]]},
{"w":14.4,"mc":0,"tl":2,"hd":8.0,"sp":14.6,"bp":[[20.9,0.5],[20.2,2.4],[19.9,4.0],[19.2,5.1],[16.8,6.4],[12.8,7.2],[7.9,7.8],[5.7,8],[-17.1,8.2],[-20.1,7.9],[-20.7,6.4],[-20.9,4],[-21.2,1.6],[-21,0.3]],"cp":[[5.7,8],[3.4,9.6],[0.9,11.0],[-7.2,11.0],[-11.8,10.0],[-17.1,8.2]],"wf":-12.7,"wr":12.7,"wg":[15.5,11.1,20.2,0],"nf":-21.7,"x":[[11,2.8,0.5,0,3.3,21.2,3],[11,0.5,2,0,8.2,19,0],[0.3,1.7,3.2,-4.8,1.8,20,3],[0.3,1.7,3.2,-2.4,1.8,20,3],[0.3,1.7,3.2,0,1.8,20,3],[0.3,1.7,3.2,2.4,1.8,20,3],[0.3,1.7,3.2,4.8,1.8,20,3]],"nn":[[3.8,1.8,10.6,7.8,6.3,-12.7,0],[4.2,2.0,11,8.0,6.2,12.7,0],[0.3,3,3.6,8.2,5.2,-6.2,3],[0.3,2.4,0.3,8.22,5.2,-7.0,2],[0.3,2.4,0.3,8.22,5.2,-6.2,2],[0.3,2.4,0.3,8.22,5.2,-5.4,2]],"c":15921906,"a":8014806,"fc":[[7.4,0.66,0.75,0,5.15,0.4,3,0,0],[6.2,0.66,0.75,0,4.55,0.4,3,0,0],[5.0,0.66,0.75,0,3.95,0.4,3,0,0],[4.4,0.66,0.75,0,3.35,0.4,3,0,0],[5.6,0.66,0.75,0,2.75,0.4,3,0,0],[7.6,0.66,0.75,0,2.15,0.4,3,0,0],[0.25,0.7,0.85,3.85,5.15,0.5,6,0,1],[0.25,0.7,0.85,3.25,4.55,0.5,6,0,1],[0.25,0.7,0.85,2.65,3.95,0.5,6,0,1],[0.25,0.7,0.85,2.35,3.35,0.5,6,0,1],[0.25,0.7,0.85,2.9499999999999997,2.75,0.5,6,0,1],[0.25,0.7,0.85,3.9499999999999997,2.15,0.5,6,0,1],[0.1,3.4,0.3,-1.6,3.6,0.65,2,0,0],[0.1,3.4,0.3,-0.8,3.6,0.65,2,0,0],[0.1,3.4,0.3,0,3.6,0.65,2,0,0],[0.1,3.4,0.3,0.8,3.6,0.65,2,0,0],[0.1,3.4,0.3,1.6,3.6,0.65,2,0,0],[7.9,0.22,0.85,0,5.55,0.5,6,0,0],[8.4,0.22,0.85,0,1.72,0.5,6,0,0],[4.2,0.9,0.6,6.2,4.95,0.2,3,"s",1],[4.0,0.28,0.5,6.2,5.2,0.45,4,"s",1],[2.6,0.18,0.5,5.4,4.55,0.5,4,"s",1],[0.55,1.1,0.45,8.1,4.7,0.45,4,"s",1],[2.4,1.6,0.7,7.8,2.7,0.3,3,0,1],[2.2,0.1,0.3,7.8,2.2,0.55,2,0,1],[2.2,0.1,0.3,7.8,2.7,0.55,2,0,1],[2.2,0.1,0.3,7.8,3.2,0.55,2,0,1],[2.0,0.12,0.9,8.5,1.9,0.6,1,0,1],[14.4,0.26,1.0,0,1.4,1.2,0,0,0],[14.4,0.1,0.5,0,1.55,1.5,1,0,0]],"hc":[[5.0,0.14,1.2,0,-17.6,0,3,0,0],[3.0,0.14,5.0,3.0,-12.0,0,3,0,1],[2.8,0.14,0.3,3.0,-14.2,0.06,2,0,1],[2.8,0.14,0.3,3.0,-13.2,0.06,2,0,1],[2.8,0.14,0.3,3.0,-12.2,0.06,2,0,1],[2.8,0.14,0.3,3.0,-11.2,0.06,2,0,1],[2.8,0.14,0.3,3.0,-10.2,0.06,2,0,1],[0.5,0.1,8.0,0,-12.0,0.02,1,0,0]]},
{"w":14.2,"mc":1,"tl":1,"hd":7.9,"sp":14.4,"bp":[[18.9,1.1],[19.2,2.8],[18.9,4.3],[17.7,5.4],[15.5,6.5],[13,7.3],[9.9,7.7],[7.2,8],[-13,8.6],[-15.5,7.9],[-18.5,7.3],[-20,6.5],[-20.1,3.9],[-19.9,1.3]],"cp":[[7.2,8],[4.1,9.5],[1.1,10.7],[-6,11],[-9.6,9.8],[-13,8.6]],"wf":-11.5,"wr":11.5,"wg":[15.6,10.9,19.1,1],"nf":-19.75,"x":[[9.6,2.2,0.5,0,3.3,19.8,3],[5.4,0.12,3.4,0,8.45,15.2,2]],"nn":[[2.6,1.1,7.2,7.3,6.5,-11.5,0],[3.4,2.6,10,7.7,6.1,11.5,0],[0.3,2.8,1.2,8.2,6.6,8,3]],"c":10330794,"a":14689084,"fc":[["c",1.7,0.7,4.5,4.9,0,3,0,1],["c",1.35,0.9,4.5,4.9,0.25,4,0,1],["c",0.75,0.5,4.5,4.9,0.55,3,0,1],[1.6,0.14,0.4,4.5,5.7,0.45,4,"s",1],[6.2,1.5,0.7,0,2.1,0.35,3,0,0],[2.7,1.5,0.7,4.55,2.1,0.35,3,0,1],[5.8,0.1,0.3,0,1.6,0.58,2,0,0],[5.8,0.1,0.3,0,2.1,0.58,2,0,0],[5.8,0.1,0.3,0,2.6,0.58,2,0,0],[2.4,0.1,0.3,4.55,1.6,0.58,2,0,1],[2.4,0.1,0.3,4.55,2.1,0.58,2,0,1],[2.4,0.1,0.3,4.55,2.6,0.58,2,0,1],[12.8,0.2,0.45,0,1.4,0.85,1,0,0],[0.2,1.2,2.0,6.3,1.9,1.6,1,0,1]],"hc":[[3.0,0.14,3.2,0,-11.5,0,3,0,0],[2.8,0.14,0.3,0,-12.6,0.06,2,0,0],[2.8,0.14,0.3,0,-11.8,0.06,2,0,0],[2.8,0.14,0.3,0,-11.0,0.06,2,0,0],[2.4,0.55,6.0,4.7,-13.2,0,0,0,1],[0.2,0.1,7.0,2.0,-14.3,0.02,2,0,1]]},
{"w":14.4,"mc":0,"tl":1,"hd":7.1,"sp":14.4,"bp":[[20.8,0.7],[21,1.8],[20.8,3.1],[20.1,4],[18.5,5],[15.4,6.2],[12.5,7.5],[10.6,7.9],[9.1,7.8],[8.4,7.1],[-12.1,7.8],[-14.6,7.6],[-16.6,7.1],[-17.6,6.4],[-17.8,5.2],[-17.7,2.9],[-17.8,0.8]],"cp":[[8.4,7.1],[6.5,8.7],[3.7,10.2],[-1.7,10.4],[-6.7,9],[-12.1,7.8]],"wf":-12.4,"wr":12.4,"wg":[15,10.1,19.1,1],"nf":-21.65,"x":[[5.2,0.12,4,0,8.1,13.2,2],[10.4,3,0.5,0,3,17.9,3],[0.3,1.4,2.6,-3.8,1.9,17.1,3],[0.3,1.4,2.6,-1.9,1.9,17.1,3],[0.3,1.4,2.6,0,1.9,17.1,3],[0.3,1.4,2.6,1.9,1.9,17.1,3],[0.3,1.4,2.6,3.8,1.9,17.1,3],[0.4,3.4,4.4,-7.5,9.1,19.3,0],[0.4,3.4,4.4,7.5,9.1,19.3,0]],"nn":[[2.6,1.2,8,7.2,6.9,-12.4,0],[3.2,2.2,9.5,7.6,6.1,12.4,0],[0.3,1.6,4,8.15,3.2,6.5,3]],"c":15105570,"a":3425960,"fc":[[3.4,1.3,0.6,4.9,4.15,0.2,3,"s",1],[2.6,0.35,0.5,4.9,4.45,0.45,4,"s",1],[1.8,0.2,0.5,4.5,3.9,0.45,4,"s",1],[3.2,0.12,0.5,4.9,3.55,0.5,1,"s",1],[9.8,1.4,0.75,0,2.0,0.4,3,0,0],[3.4,1.0,0.7,0,4.5,0.3,3,0,0],[1.8,1.6,0.6,5.35,2.0,0.3,3,0,1],[9.4,0.1,0.3,0,1.6,0.58,2,0,0],[9.4,0.1,0.3,0,2.0,0.58,2,0,0],[9.4,0.1,0.3,0,2.4,0.58,2,0,0],[10.4,0.14,0.5,0,1.25,0.85,1,0,0]],"hc":[[5.2,0.16,7.0,0,-12.2,0,3,0,0],[5.0,0.14,0.3,0,-14.6,0.06,2,0,0],[5.0,0.14,0.3,0,-13.6,0.06,2,0,0],[5.0,0.14,0.3,0,-12.6,0.06,2,0,0],[5.0,0.14,0.3,0,-11.6,0.06,2,0,0],[5.0,0.14,0.3,0,-10.6,0.06,2,0,0],[5.0,0.14,0.3,0,-9.6,0.06,2,0,0],[0.18,0.1,7.0,2.7,-12.2,0.02,1,0,1]]}];
function mkSpec(q){const o=Object.assign({w:14,mc:0,sw:0,tl:2},q);
  o.bp=[[q.xf,1.4],[q.xf+.8,q.hf*.55,q.xf-1,q.hf],[q.xw+.5,q.hc],[q.xb-.5,q.hd],[q.xr+1,q.hd-.8],[q.xr,q.hd-3],[q.xr,1.4]];
  o.cp=[[q.xw,q.hc],[(q.xw+q.x1)/2+.4,(q.hc+q.rh)/2+.5],[q.x1,q.rh],[q.x2,q.rh-.1],[(q.x2+q.xb)/2-.4,(q.rh+q.hd)/2+.3],[q.xb,q.hd]];
  o.wf=-q.wb/2;o.wr=q.wb/2;o.sp=o.w-1.5;o.wg=[q.ww,q.wy,-q.xr-.8,o.sw];
  o.fx=[[7,1.6,.5,0,Math.max(2.4,q.hf*.5),.15,3]];o.fm=[[3.8,.9,.5,5,q.hf-1.2,.3,4]];return o}
// lampu belakang: tl 1 = menyambung, 2 = dua lampu, 3 = dua tegak vertikal menyambung ke spoiler
function tlg(s,tz){const g=[],y=s.hd-2.9,add=(w,h,d,x,yy,zz)=>g.push([new THREE.BoxGeometry(w,h,d).translate(x,yy,zz),0]);
  // z permukaan belakang bodi di ketinggian lampu (kontur bp + bevel .6), supaya lampu menonjol dan tidak tertanam di bodi
  const b=s.bp,pt=i=>b[i].length>2?[b[i][2],b[i][3]]:[b[i][0],b[i][1]];let m=0;
  for(let i=0;i<b.length-1;i++){const p=pt(i),q=pt(i+1);if((p[1]-y)*(q[1]-y)<=0&&p[1]!==q[1]){const x=p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);if(x<0)m=Math.max(m,-x)}}
  const z=(m||tz-.6)+.7,t=tf(z);
  if(s.tl===1)add(s.w*.8*t,.9,.5,0,y,z);   // menyambung (Porsche, McLaren)
  else if(s.tl===3)[-1,1].forEach(q=>add(.6,5.4,.5,q*s.wg[0]/2,s.wg[1]-1.5,s.wg[2]+2));   // dua tegak vertikal nyambung spoiler (Hypercar)
  else[-1,1].forEach(q=>add(3.6,1,.5,q*s.w*.31*t,y,z));   // dua lampu
  return mrg(g)}
SP.forEach((s,i)=>Object.assign(s,SPQ[i].bp?SPQ[i]:mkSpec(SPQ[i])));
const CSC=[.92,.95,.95];   // skala bodi mobil (lebar, tinggi, panjang); roda tetap
const tf=z=>z<-6?.76+.24*Math.max(0,(z+18)/12):z>12?1-.12*(z-12)/6:1,
  CL=[0,0,0x15171a,0x0b0b0b,0xffffee,0xcc2222,0xc8ccd2,0x0c1218,0xffcc33],
  WP=k=>{const s=SP[k],x=((s.tk||s.w)/2-.1)*CSC[0],zf=s.wf*CSC[2],zr=s.wr*CSC[2];return[[-x,zf],[x,zf],[-x,zr],[x,zr]]};
function geosNA(k){   // stock car: bodi lebar, kabin tinggi, spoiler belakang, roda terbuka
  const P=[],A=[],D=[],GG=[],W=[],bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),DK=0x15171a,GL=0x0c1218,X=(L,g,c,x,y,z,rx)=>ad(L,g,c,x,y,z,rx),prof=(pts,w)=>ext(pts,w,undefined,0).geometry;
  P.push([prof([[21,1.3],[21.2,3.9],[19,4.6],[16,5.5],[13.5,6.5],[11,6.9],[7,6.9],[-12,6.9],[-19,6.9],[-20.6,6.2],[-20.6,1.3]],14.0),0]);   // bodi sedikit lebih tinggi: kap menutup sampai atas ban
  GG.push([prof([[6.5,6.8],[3,10.2],[.5,11.7],[-6,11.9],[-10.5,10.4],[-13.5,7.2]],9.4),GL]);   // kabin = kaca (bukan solid)
  [-1,1].forEach(m=>{X(A,bx(.5,.5,7.8),0,m*4.7,9.25,-3.5,-.68);X(A,bx(.5,.5,8.9),0,m*4.7,9.55,9.75,.56)});
  A.push([prof([[1.5,11.9],[.5,12.2],[-6,12.4],[-7,12.0]],9.4),0]);
  X(GG,bx(9.4,.25,7.4),GL,0,9.5,-3.6,-.68);X(GG,bx(9.4,.25,8.4),GL,0,9.7,9.8,.56);
  [-1,1].forEach(m=>{X(GG,bx(.25,2.4,10.5),GL,m*4.75,9.6,3);X(D,bx(.8,1,26),DK,m*6.8,1.1,0);X(D,bx(.8,4,1.4),DK,m*4.8,7.4,19.3);X(D,bx(.4,3.2,4),DK,m*7.6,9.4,19.5)});   // panel fender dihapus: ban terbuka
  X(D,bx(15.2,.5,3.4),DK,0,.9,-21.4);
  [-1,1].forEach(m=>[-13.5,13.2].forEach(z=>{X(P,bx(1.5,.8,7.6),0,m*7.55,6.7,z);X(D,bx(.3,.3,7.8),DK,m*8.3,6.2,z)}));   // fender flare: menutup atas ban, sisi ban tetap terlihat
  // ===== sayap belakang GT3 (foto): bidang utama lebar, flap aksen, endplate tinggi, dua tiang swan-neck, difuser =====
  {const WZ=19.4,WY=9.7;
   X(D,bx(15.4,.5,3.6),DK,0,WY,WZ,-.09);X(A,bx(15.4,.2,1.1),0,0,WY+.55,WZ+1.5,-.4);
   [-1,1].forEach(m=>{X(D,bx(.4,3.1,4.8),DK,m*7.75,WY-.1,WZ+.3);X(A,bx(.45,.5,1.6),0,m*7.75,WY+1.0,WZ+1.0);
     X(D,bx(.8,3.5,1.1),DK,m*3.7,8.15,WZ+.7);X(D,bx(.8,.5,2.8),DK,m*3.7,WY+.3,WZ+.5)});
   X(D,bx(11,1.0,1.4),DK,0,1.8,21.0);[-3.6,-1.8,0,1.8,3.6].forEach(q=>X(D,bx(.25,1.0,1.4),0x2a2d33,q,1.8,21.1))}
  const wp=(L,x,y,z)=>{ad(L,new THREE.CylinderGeometry(3,3,2.8,16).rotateZ(Math.PI/2),0x141414,x,y,z);ad(L,new THREE.CylinderGeometry(2.1,2.1,2.9,14).rotateZ(Math.PI/2),0x2b2d31,x,y,z);for(let q=0;q<5;q++)ad(L,bx(2.9,.4,4.2).rotateX(q*Math.PI/5),0x15171a,x,y,z)};
  const HLl=[],T=[[bx(3.2,1.2,.4).translate(-5.6,5.6,21.1),0],[bx(3.2,1.2,.4).translate(5.6,5.6,21.1),0]];
  // ===== muka Mercedes-AMG GT3 (foto depan): grille Panamericana + bintang, lampu LED miring, intake bawah + fog light, endplate & canard; semua menonjol keluar dari hidung bodi =====
  {const CH=0xc8ccd2,BK=0x0b0b0b,LP=0xffffee,gy=3.05,fz=-21.7,cy=(r,d)=>new THREE.CylinderGeometry(r,r,d,r>.5?20:12).rotateX(Math.PI/2),hl=(g,x,y,z)=>HLl.push([g.clone().translate(x,y,z),0xffffff]);
   X(D,bx(8.6,1.8,.7),BK,0,gy,fz);
   for(let i=-7;i<=7;i++)X(D,bx(.2,1.5,.35),CH,i*.56,gy,fz-.4);
   X(D,bx(8.9,.26,.5),CH,0,gy+.95,fz-.4);X(D,bx(8.9,.26,.5),CH,0,gy-.95,fz-.4);
   [-1,1].forEach(m=>X(D,bx(.26,1.9,.5),CH,m*4.4,gy,fz-.4));
   X(D,cy(.85,.3),CH,0,gy,fz-.6);X(D,cy(.68,.3),BK,0,gy,fz-.7);
   [0,2.0944,-2.0944].forEach(a=>X(D,bx(.16,.6,.1).translate(0,.3,0).rotateZ(a),CH,0,gy,fz-.8));
   X(D,cy(.17,.2),CH,0,gy,fz-.85);
   X(D,bx(9.2,.9,.5),BK,0,1.75,fz+.05);X(D,bx(9.0,.08,.12),0x2a2d33,0,1.5,fz-.25);X(D,bx(9.0,.08,.12),0x2a2d33,0,2.0,fz-.25);
   X(D,bx(3.0,.7,.15),0xeeeeee,0,1.75,fz-.3);X(D,bx(3.1,.08,.16),BK,0,2.12,fz-.3);
   [-1,1].forEach(m=>{
     const r=m*.22,hh=bx(4.0,1.2,.7).rotateZ(r),l=bx(3.4,.32,.3).rotateZ(r),d=bx(3.1,.12,.3).rotateZ(r),f=cy(.34,.3);
     X(D,hh,BK,m*6.0,3.3,fz+.05);
     hl(l,m*6.0,3.5,fz-.42);X(D,l,LP,m*6.0,3.5,fz-.42);
     hl(d,m*5.9,3.0,fz-.42);X(D,d,LP,m*5.9,3.0,fz-.42);
     X(D,bx(2.2,1.0,.5),BK,m*5.9,1.8,fz+.05);
     hl(f,m*5.9,1.8,fz-.3);X(D,f,LP,m*5.9,1.8,fz-.3);
     X(D,bx(.4,1.7,3.4),BK,m*7.7,1.7,-21.3);
     X(D,bx(1.2,.12,1.1),BK,m*6.9,2.7,-22.0)});
   // satu strip aksen di kanan kap (mengikuti kontur) + scoop tengah kap
   [[2.31,.308,-20.1,4.25],[3.13,.291,-17.5,5.05],[2.69,.381,-14.75,6.0],[2.53,.159,-12.25,6.7],[4.2,0,-8.9,6.9]].forEach(q=>X(A,bx(1.2,.12,q[0]),0,2.8,q[3]+.06,q[2],-q[1]));
   X(P,bx(4.0,.4,4.4),0,0,7.0,-9.6);X(D,bx(3.2,.1,3.4),BK,0,7.22,-9.6);
   for(let i=0;i<5;i++)X(D,bx(3.0,.05,.14),0x2a2d33,0,7.28,-10.9+i*.65);
   X(A,bx(15.8,.14,.5),0,0,1.22,-22.9)}
  for(const L of[P,A,D,GG,HLl,T])L.forEach(e=>e[0].scale(CSC[0],CSC[1],CSC[2]));
  const DW=D.concat(GG);WP(k).forEach(p=>wp(DW,p[0],3,p[1]));wpN(W,0,0,0);
  return GC[k]={P:mrg(P),A:mrg(A),D:mrg(D),GL:GG.length?mrg(GG):null,DW:mrg(DW),W:mrg(W),HL:mrg(HLl),T:mrg(T)}}
function geosF1(k){
  const P=[],A=[],D=[],W=[],bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),DK=0x15171a,X=(L,g,c,x,y,z,rx)=>ad(L,g,c,x,y,z,rx),
    prof=(pts,w)=>ext(pts,w,undefined,0).geometry;
  // === F1 DIDESAIN ULANG DARI NOL (acuan: Mercedes 2026, konsep F1 2026, halo, kokpit W14) ===
  const BKc=0x0b0b0b,GRY=0x2a2d33,RD=0xff2a2a,Tb=(pts,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(v[0],v[1],v[2]))),24,r,8,false);
  // lantai + monokok ramping + sidepod dengan undercut + engine cover
  X(D,bx(12.6,.4,28),DK,0,.55,1);
  P.push([ext([[23,1.0],[22.5,1.5],[18,2.0],[11,2.5],[6,3.2],[2.5,4.2],[-3,4.6],[-8,4.2],[-12,3.3],[-15,2.3],[-16,1.0]],2.6,undefined,1).geometry,0]);
  P.push([prof([[-2.5,3.8],[-3.6,6.4],[-5.5,7.0],[-9,6.0],[-14,4.1],[-18,2.4],[-18,1.4],[-2.5,1.4]],2.0),0]);
  [-1,1].forEach(m=>{
    P.push([prof([[8.5,1.2],[8.5,3.3],[5,4.3],[-1,4.0],[-6,3.0],[-10,2.2],[-14,1.8],[-14,1.2]],2.9).translate(m*4.8,0,0),0]);
    X(D,bx(3.2,1.8,.3),BKc,m*4.8,2.9,-9.0);X(D,bx(2.4,.7,11),BKc,m*4.4,1.25,-1);   // inlet + undercut gelap
    X(A,bx(.45,.35,6),0,m*3.4,4.6,-3);X(A,bx(.3,1.5,8),0,m*6.3,2.7,-4.5);   // strip aksen
    X(D,bx(.2,2.4,3.4),DK,m*3.7,2.3,-11);X(D,bx(.2,1.6,2.6),DK,m*5.0,2.0,-10);   // bargeboard
    X(D,bx(5.2,.3,.5),DK,m*5.0,2.6,-13.4);X(D,bx(5.2,.3,.5),DK,m*5.0,3.7,-15);X(D,bx(5.2,.3,.5),DK,m*5.0,2.6,13.2);X(D,bx(5.2,.3,.5),DK,m*5.0,3.7,15);
    [-14,14.2].forEach(z=>{const g=bx(.3,3.6,.3);g.rotateZ(m*.75);X(D,g,DK,m*5.4,3.6,z)});   // wishbone
    X(D,bx(2.0,.25,.25),DK,m*2.9,6.1,-4.2);X(D,bx(.9,.7,.25),GRY,m*4.0,6.3,-4.3);   // spion
    X(D,bx(.4,2.6,4.2),DK,m*7.9,1.6,-21.5);X(D,bx(.35,.5,4.8),DK,m*7.9,.45,-21.3);X(D,bx(.3,1.4,2.4),DK,m*6.5,2.4,-21.0);   // endplate sayap depan
    X(D,bx(.5,1.1,2.6),DK,m*.9,1.5,-20.6);   // pylon hidung
    X(D,bx(.4,4.6,3.8),DK,m*6.0,6.0,19.4);X(A,bx(.45,1.0,2.4),0,m*6.0,8.1,19.6);   // endplate sayap belakang
    X(D,bx(.5,4.6,1.0),DK,m*.9,5.2,17.6);   // pilar sayap belakang
    X(D,bx(1.2,.25,6),DK,m*6.8,.9,2)});   // sirip tepi floor
  X(D,new THREE.TorusGeometry(1.0,.2,6,14),BKc,0,5.5,3.5);X(D,bx(.3,3.2,9),DK,0,5.9,11);   // airbox + sirip hiu
  // kokpit + HALO tebal (tiang tengah, dua lengan melengkung, tumpuan belakang) + helm + visor
  X(D,bx(2.2,.3,5.4),0x0c1218,0,4.5,-.8);
  {const HC=0x1c1e22;D.push([Tb([[0,3.7,-5.9],[0,5.6,-5.2],[0,7.5,-4.3]],.38),HC]);
   [-1,1].forEach(m=>{D.push([Tb([[0,7.5,-4.3],[m*1.1,7.6,-3.3],[m*2.1,7.3,-1.7],[m*2.5,6.6,.5],[m*2.4,5.4,2.2],[m*2.1,4.2,3.1]],.38),HC]);D.push([new THREE.SphereGeometry(.5,8,6).translate(m*2.1,4.3,3.1),0x6a6e75])});
   D.push([new THREE.SphereGeometry(.5,8,6).translate(0,7.5,-4.3),HC]);D.push([new THREE.SphereGeometry(.45,8,6).translate(0,4.0,-5.8),0x6a6e75])}
  A.push([new THREE.SphereGeometry(1.1,10,8).translate(0,5.7,-.4),0]);X(D,bx(1.4,.5,.9),0x0a0a0a,0,5.8,-1.2);
  // sayap depan 3 elemen (aksen di tepi depan)
  X(D,bx(15.6,.3,2.4),DK,0,.9,-22.3);X(D,bx(14.8,.25,1.6),DK,0,1.55,-21.4,.18);X(D,bx(13.8,.22,1.2),DK,0,2.2,-20.6,.3);X(A,bx(15,.2,.6),0,0,1.1,-23.1);
  // sayap belakang 2 elemen + beam wing + crash structure + knalpot + lampu hujan + difuser bersirip
  X(D,bx(11.6,.4,2.2),DK,0,7.5,19.4);X(A,bx(11.6,.22,1.4),0,0,8.3,19.9,.35);X(D,bx(9.2,.3,1.3),DK,0,3.0,19.0);
  X(D,bx(1.6,1.3,2.0),DK,0,2.3,20.6);X(D,new THREE.CylinderGeometry(.35,.35,3,10).rotateX(Math.PI/2),0x1c1c1c,0,3.8,19.8);X(D,bx(.8,.8,.3),RD,0,2.9,21.5);
  X(D,bx(10.5,1.4,3.2),DK,0,1.5,18.2,-.3);[-4.6,-2.6,0,2.6,4.6].forEach(q=>X(D,bx(.2,1.4,3.2),DK,q,1.4,18.4));
  const wp=(L,x,y,z)=>{ad(L,new THREE.CylinderGeometry(3,3,2.8,16).rotateZ(Math.PI/2),0x141414,x,y,z);ad(L,new THREE.CylinderGeometry(2.1,2.1,2.9,14).rotateZ(Math.PI/2),0xc8ccd2,x,y,z);for(let q=0;q<5;q++)ad(L,bx(2.9,.4,4.2).rotateX(q*Math.PI/5),0x15171a,x,y,z)};
  const HLl=[[bx(1,.5,.5).translate(0,2.2,-19),0xffffff]],T=[[bx(1.5,2.2,.5).translate(0,2.7,19.9),0],[bx(.35,2.6,.35).translate(-6.7,5.6,21.2),0],[bx(.35,2.6,.35).translate(6.7,5.6,21.2),0]];   // lampu hujan tengah + lampu merah di endplate
  for(const L of[P,A,D,HLl,T])L.forEach(e=>e[0].scale(CSC[0],CSC[1],CSC[2]));
  const DW=D.slice();WP(k).forEach(p=>wp(DW,p[0],3,p[1]));wpN(W,0,0,0);
  return GC[k]={P:mrg(P),A:mrg(A),D:mrg(D),DW:mrg(DW),W:mrg(W),HL:mrg(HLl),T:mrg(T)}}
// kontur bp -> titik (kurva kuadratik disampel); dipakai untuk menempelkan detail muka/kap tepat di permukaan bodi (kontur + bevel .6)
function bpPts(bp){const o=[[bp[0][0],bp[0][1]]];for(let i=1;i<bp.length;i++){const a=bp[i-1],b=bp[i],p0=a.length>2?[a[2],a[3]]:[a[0],a[1]];if(b.length>2){for(let t=1;t<=8;t++){const u=t/8,v=1-u;o.push([v*v*p0[0]+2*v*u*b[0]+u*u*b[2],v*v*p0[1]+2*v*u*b[1]+u*u*b[3]])}}else o.push([b[0],b[1]])}return o}
function geos(k){
  if(GC[k])return GC[k];if(SP[k].f1)return geosF1(k);if(SP[k].na)return geosNA(k);
  const s=SP[k],P=[],A=[],D=[],GG=[],W=[],wg=s.wg,t2=s.cp[2],t3=s.cp[3],bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),
    nf=s.nf!=null?s.nf:-((s.bp[0][0]+2*s.bp[1][0]+s.bp[1][2])/4+.7),tz=-s.bp[s.bp.length-1][0]+.6,
    put=(q,mx,zb,tp)=>{const z=q[5]+zb,g=q[0]==='c'?new THREE.CylinderGeometry(q[1],q[1],q[2],14).rotateX(Math.PI/2):bx(q[0],q[1],q[2]),c=q[6];ad(c===0?P:c===1?A:D,g,CL[c],q[3]*mx*(tp?tf(z):1),q[4],z,q[7])};
  P.push([ext(s.bp,s.w,undefined,1).geometry,0]);GG.push([ext(s.cp,s.cw||s.w-4.5,undefined,0).geometry,0x0c1218]);
  ad(P,bx((s.cw||s.w-4.5)-.1,.45,t2[0]-t3[0]),0,0,t3[1]+.6,-(t2[0]+t3[0])/2);
  {const cw=(s.cw||s.w-4.5)/2+.15,q=s.cp.map(p=>p.length>2?[p[2],p[3]]:[p[0],p[1]]);for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])+.4,t=(i===0||i===q.length-2)?1:.75;[-1,1].forEach(m=>ad(D,bx(.85,t,L),0x15171a,m*cw,(a[1]+b[1])/2+.15,-(a[0]+b[0])/2,Math.atan2(a[1]-b[1],a[0]-b[0])))}}   // rangka atap: tiang A, rel atap, tiang C (sebelumnya hanya kaca)
  const a0=s.cp[0],a1=s.cp[1];   // kaca spion di pangkal tiang A
  [-1,1].forEach(m=>{ad(A,bx(.25,.8,24),0,m*(s.w/2+.15),3.4,0);ad(D,bx(.5,.9,26),0x15171a,m*(s.w/2-.2),1.9,0);
    ad(s.mc===1?A:D,bx(1.8,.8,1.5),0x15171a,m*(s.mx||s.w/2+.2),(a0[1]+a1[1])/2+.2,-(a0[0]+a1[0])/2+.3)});
  // sayap belakang: tipe 0 tiang dari bawah, tipe 1 swan-neck (tiang naik di atas sayap)
  const ww=wg[0],wy=wg[1],wz=wg[2],hi=wg[3]?wy+1.3:wy-.25;
  if(s.bl){ad(D,bx(14.6,3.3,.55),0x15171a,0,8.9,18.5,.2);ad(A,bx(14.6,.22,.65),0,0,10.55,18.85,.2);ad(D,bx(12.6,.5,2.6),0x15171a,0,7.3,18.6);[-1,1].forEach(m=>ad(D,bx(.3,3,1.6),0x15171a,m*7.4,8.7,18.4))}else{
  ad(D,bx(ww,.5,3.4),0x15171a,0,wy,wz,-.06);ad(A,bx(ww,.2,.7),0,0,wy+.3,wz-1.3);ad(D,bx(ww*.96,.22,1.5),0x15171a,0,wy+.9,wz+1.5,-.4);   // bidang utama miring + flap atas
  [-1,1].forEach(m=>{ad(D,bx(.4,3.6,4.8),0x15171a,m*ww/2,wy-.1,wz+.4);ad(A,bx(.45,.6,2),0,m*ww/2,wy+1.2,wz+1.3);   // endplate besar menjorok ke belakang (foto acuan GT3)
    ad(D,bx(.8,hi-5,1.4),0x15171a,m*4.6,(hi+5)/2,wz-(wg[3]?1:0));ad(D,bx(.9,.4,2.4),0x15171a,m*4.6,5.2,wz-(wg[3]?1:0));   // dua tiang + tapak di dek
    if(wg[3])ad(D,bx(.8,.45,3.6),0x15171a,m*4.6,wy+.5,wz-.3)})}   // swan-neck: lengan atas menempel di sisi atas sayap
  ad(D,bx(s.w-2.5,1.4,3.2),0x15171a,0,2.5,tz-.2,-.25);ad(D,bx(s.sp,.5,2.6),0x15171a,0,1.5,nf+.7);
  (s.x||[]).forEach(q=>put(q,1,0,0));(s.fx||[]).forEach(q=>put(q,1,nf,0));
  [-1,1].forEach(m=>{(s.m||[]).forEach(q=>put(q,m,0,1));(s.nn||[]).forEach(q=>put(q,m,0,0));(s.fm||[]).forEach(q=>put(q,m,nf,1))});
  const wp=(L,x,y,z)=>{ad(L,new THREE.CylinderGeometry(3,3,2.8,16).rotateZ(Math.PI/2),0x141414,x,y,z);ad(L,new THREE.CylinderGeometry(2.1,2.1,2.9,14).rotateZ(Math.PI/2),0xc8ccd2,x,y,z);for(let q=0;q<5;q++)ad(L,bx(2.9,.4,4.2).rotateX(q*Math.PI/5),0x15171a,x,y,z)};
  // lampu depan (menyala saat malam): ikut posisi lampu pada daftar fm/fx (warna 4)
  const HLl=[],hput=(q,mx,zb,tp)=>{if(q[6]!==4)return;const z=q[5]+zb-.25,g=q[0]==='c'?new THREE.CylinderGeometry(q[1]*1.08,q[1]*1.08,q[2],12).rotateX(Math.PI/2):bx(q[0]*1.06,q[1]*1.12,q[2]);g.translate(q[3]*mx*(tp?tf(z):1),q[4],z);HLl.push([g,0xffffff])};
  (s.fx||[]).forEach(q=>hput(q,1,nf,0));[-1,1].forEach(m=>(s.fm||[]).forEach(q=>hput(q,m,nf,1)));
  // ===== muka & kap baru (fc/hc): posisi dihitung dari permukaan bodi sehingga selalu menempel =====
  // fc: [lebar,tinggi,dalam,x,y,tonjol,warna,rx|'s'(ikut lereng),cermin]   hc: [lebar,tinggi,dalam,x,z,angkat,warna,0,cermin]   ('c',radius,panjang,...) = silinder
  if(s.fc||s.hc){const PP=bpPts(s.bp),FS=y=>{let m=-1e9;for(let i=0;i<PP.length;i++){const a=PP[i],b=PP[(i+1)%PP.length];if((a[1]-y)*(b[1]-y)<=0&&a[1]!==b[1]){const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);if(x>m)m=x}}return m<-1e8?PP[0][0]:m},
      TS=x=>{let m=-1e9;for(let i=0;i<PP.length;i++){const a=PP[i],b=PP[(i+1)%PP.length];if((a[0]-x)*(b[0]-x)<=0&&a[0]!==b[0]){const y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);if(y>m)m=y}}return m<-1e8?6:m},
      mk=(q,z,y,rx)=>{const cy=q[0]==='c',c=q[6];(q[8]?[-1,1]:[1]).forEach(m=>{
        ad(c===0?P:c===1?A:D,cy?new THREE.CylinderGeometry(q[1],q[1],q[2],16).rotateX(Math.PI/2):bx(q[0],q[1],q[2]),CL[c],q[3]*m,y,z,rx);
        if(c===4){const g=cy?new THREE.CylinderGeometry(q[1]*1.08,q[1]*1.08,q[2],12).rotateX(Math.PI/2):bx(q[0]*1.06,q[1]*1.12,q[2]);if(rx)g.rotateX(rx);g.translate(q[3]*m,y,z-.25);HLl.push([g,0xffffff])}})};
    (s.fc||[]).forEach(q=>{const y=q[4],sf=FS(y)+.6,rx=q[7]==='s'?Math.atan2(FS(y-.6)-FS(y+.6),1.2):(q[7]||0);mk(q,-sf+q[2]/2-q[5],y,rx)});
    (s.hc||[]).forEach(q=>{const z=q[4],d=q[2],yf=TS(-z+d/2)+.6,yr=TS(-z-d/2)+.6;mk(q,z,(yf+yr)/2+q[1]/2-.06+(q[5]||0),-Math.atan2(yr-yf,d))})}
  if(!HLl.length)[-1,1].forEach(m=>hput([3,.8,.5,4.6,4.8,.9,4],m,nf,1));
  for(const L of[P,A,D,GG,HLl])L.forEach(e=>e[0].scale(CSC[0],CSC[1],CSC[2]));
  const DW=D.concat(GG);WP(k).forEach(p=>wp(DW,p[0],3,p[1]));wpN(W,0,0,0);
  return GC[k]={P:mrg(P),A:mrg(A),D:mrg(D),GL:GG.length?mrg(GG):null,DW:mrg(DW),W:mrg(W),HL:mrg(HLl),T:tlg(s,tz).scale(CSC[0],CSC[1],CSC[2])}}
function mdFlake(m){m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFp=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFp;').replace('#include <color_fragment>','#include <color_fragment>\nfloat fn=fract(sin(dot(floor(vFp*5.),vec3(12.9898,78.233,37.719)))*43758.5453);diffuseColor.rgb*=.9+.2*fn;')};return m}
const GC=[],NM={},MD=mdFlake(new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x555555})),
  NPG=new THREE.PlaneGeometry(3.6,3.6),TLG=new THREE.BoxGeometry(10.5,.6,.4).translate(0,4.6,16.8),
  SDG=new THREE.PlaneGeometry(17.5,41).rotateX(-Math.PI/2).translate(0,.35,0),SDM=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-6}),
  PAL=[0xc0392b,0x2e86de,0xf1c40f,0xe67e22,0x8e44ad,0x27ae60,0xf2f2f2,0x1b1d21,0x16a085,0xe84393,0x7f8c8d,0x00d2be],
  NUMS=[3,5,7,8,11,12,14,17,18,19,21,24,25,27,28,29,31,33,36,41,44,46];
const nmat=n=>NM[n]||(NM[n]=new THREE.MeshBasicMaterial({map:nt(n),transparent:true}));
function mrg(L){const ps=[],ns=[],cs=[],c=new THREE.Color();
  L.forEach(([g,h])=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position.array,n=g.attributes.normal.array;c.set(h);
    for(let i=0;i<p.length;i+=3){ps.push(p[i],p[i+1],p[i+2]);ns.push(n[i],n[i+1],n[i+2]);cs.push(c.r,c.g,c.b)}});
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));m.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));m.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));return m}
const ad=(L,g,h,x,y,z,rx)=>{if(rx)g.rotateX(rx);g.translate(x,y,z);L.push([g,h])};
/* ===== BAN & PELEK BUATAN GAME (dipakai di SEMUA mobil, bukan dari model 3D): ban bahu membulat + alur tapak, bibir pelek perak,
   jari-jari emas, mur kunci merah, cakram rem. Cincin warna kompon (Soft merah, Medium kuning, dst) dipasang terpisah di sisi luar ban ===== */
function wpN(L,x,y,z){const PI=Math.PI,cy=(r,h,s,o)=>new THREE.CylinderGeometry(r,r,h,s||20,1,!!o).rotateZ(PI/2),bxg=(a,b,c)=>new THREE.BoxGeometry(a,b,c),
  pr=[[1.95,-1.3],[2.2,-1.39],[2.6,-1.4],[2.86,-1.3],[2.97,-.98],[3,-.63],[3,.63],[2.97,.98],[2.86,1.3],[2.6,1.4],[2.2,1.39],[1.95,1.3]].map(p=>new THREE.Vector2(p[0],p[1]));
  ad(L,new THREE.LatheGeometry(pr,22).rotateZ(PI/2),0x151517,x,y,z);
  for(const gx of[-.72,0,.72])ad(L,cy(3.02,.11,22,true),0x060607,x+gx,y,z);
  for(const s of[-1,1]){
    ad(L,cy(2.02,.2,22,true),0xd0d4db,x+s*1.3,y,z);
    ad(L,new THREE.CircleGeometry(1.95,22).rotateY(s*PI/2),0x0f1012,x+s*1.04,y,z);
    for(let q=0;q<8;q++)ad(L,bxg(.16,1.65,.3).translate(0,1.1,0).rotateX(q*PI/4),0xc9a24b,x+s*1.12,y,z);
    ad(L,cy(.6,.34,14),0x9096a0,x+s*1.2,y,z);ad(L,cy(.3,.2,10),0xd8261b,x+s*1.37,y,z)}
  ad(L,cy(1.55,.22,22),0x5c6068,x,y,z);ad(L,cy(.95,.5,14),0x3a3d42,x,y,z)}
function geosOld(k){
  if(GC[k])return GC[k];
  const s=SP[k],P=[],A=[],D=[],W=[],wg=s.wg,t2=s.cp[2],t3=s.cp[3],bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  P.push([ext(s.bp,s.w,undefined,1).geometry,0]);D.push([ext(s.cp,s.w-3,undefined,0).geometry,0x0c1218]);
  ad(P,bx(8.4,.45,t2[0]-t3[0]),0,0,t3[1]+.6,-(t2[0]+t3[0])/2);
  [-1,1].forEach(m=>{
    ad(A,bx(.25,.8,19),0,m*6.85,3.3,1.5);ad(D,bx(.5,.9,20),0x15171a,m*6.2,1.9,0);
    ad(D,bx(.4,3,3.8),0x15171a,m*wg[0]/2,wg[1]-.2,wg[2]);ad(D,bx(.8,4,1.4),0x15171a,m*4.4,wg[1]-1.9,wg[2]);
    ad(D,bx(2.6,.7,.5),0xffffee,m*4.6,3.7,-16.2)});
  ad(D,bx(wg[0],.5,3.4),0x15171a,0,wg[1],wg[2]);ad(A,bx(wg[0],.2,.7),0,0,wg[1]+.3,wg[2]-1.3);
  ad(D,bx(12,1.4,3.2),0x15171a,0,2.5,16,-.25);ad(D,bx(13,.5,2.6),0x15171a,0,1.5,-16.5);
  GR[s.gr].forEach(q=>ad(D,bx(q[0],q[1],.5),0x0b0b0b,q[2],q[3],-16.7));
  const wp=(L,x,y,z)=>{ad(L,new THREE.CylinderGeometry(3,3,2.8,16).rotateZ(Math.PI/2),0x141414,x,y,z);ad(L,new THREE.CylinderGeometry(2.1,2.1,2.9,14).rotateZ(Math.PI/2),0xc8ccd2,x,y,z);for(let q=0;q<5;q++)ad(L,bx(2.9,.4,4.2).rotateX(q*Math.PI/5),0x15171a,x,y,z)};
  const DW=D.slice();[[-6.5,-10.5],[6.5,-10.5],[-6.5,10.5],[6.5,10.5]].forEach(p=>wp(DW,p[0],3,p[1]));wpN(W,0,0,0);
  return GC[k]={P:mrg(P),A:mrg(A),D:mrg(D),DW:mrg(DW),W:mrg(W)}}
const HLM=new THREE.MeshBasicMaterial({color:0xfff2c4}),BHL=new THREE.SphereGeometry(.8,8,6).translate(0,5.6,-8.3),
  POOLG=new THREE.PlaneGeometry(58,250).rotateX(-Math.PI/2).translate(0,.7,-146),
  POOLM=new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
    const lobe=(cx,w,a)=>{x.save();x.translate(cx,512);x.scale(w,1);const g=x.createRadialGradient(0,0,4,0,0,505);g.addColorStop(0,'rgba(255,246,214,'+a+')');g.addColorStop(.16,'rgba(255,240,196,'+a*.6+')');g.addColorStop(.5,'rgba(255,233,178,'+a*.22+')');g.addColorStop(1,'rgba(255,228,170,0)');x.fillStyle=g;x.fillRect(-1100,-1100,2200,1100);x.restore()};
    lobe(84,.2,.9);lobe(172,.2,.9);lobe(128,.3,.55);
    x.globalCompositeOperation='destination-in';const m=x.createLinearGradient(0,0,256,0);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.22,'#000');m.addColorStop(.78,'#000');m.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=m;x.fillRect(0,0,256,512);return new THREE.CanvasTexture(c)})(),
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-6});
const TRM=TR.map(t=>new THREE.MeshBasicMaterial({color:t.c,side:THREE.DoubleSide})),RGG=new THREE.RingGeometry(2.35,2.85,28);
function tireVis(m,t){const r=m.userData.rg;if(!r||m.userData.ti===t)return;m.userData.ti=t;r.forEach(x=>x.material=TRM[t]||TRM[1])}
// ===== INTERIOR KOKPIT dari foto acuan (Porsche, Audi, Lexus, McLaren, BMW, Mercedes, F1, NASCAR, Hypercar) + kamera COCKPIT =====
const ISTY=['mer','aud','bmw','lex','por','mcl','hyp','hyp','hyp','hyp','f1','f1','f1','f1','nas','nas','nas','nas','mer','mcl'],IC={},IT={},IPT={},IST={},MC={},PNL={por:1,mer:1,hyp:1,mcl:1},
IW={ // tombol & knob setir: [x,y,radius,warna] pada kanvas 512x384
 por:{l:'#c9a227',b:[[66,128,15,'#2a5bd8'],[112,142,15,'#2fbf3a'],[158,150,15,'#111'],[354,150,15,'#111'],[400,142,15,'#e9a31a'],[446,128,15,'#d8262b'],[66,214,14,'#d8262b'],[66,252,14,'#f08a1c'],[66,290,14,'#33b5c8'],[446,214,14,'#e8c21a'],[446,252,14,'#2a8fd8'],[446,290,14,'#f08a1c']]},
 aud:{l:'#2fe08a',b:[[256,104,9,'#2fe08a'],[210,312,9,'#e83030'],[302,312,9,'#e8e8e8']]},
 lex:{l:'#cfd3d8',b:[[110,125,16,'#e8c21a'],[88,175,16,'#2a5bd8'],[88,220,16,'#e0e0e0'],[88,262,16,'#f08a1c'],[140,235,16,'#2fbf3a'],[372,235,16,'#2fbf3a'],[424,262,16,'#f08a1c'],[424,220,16,'#e8c21a'],[424,175,16,'#d8262b'],[402,125,16,'#2a5bd8'],[190,100,20,'#2fbf3a'],[256,104,20,'#d8262b'],[322,100,20,'#2a5bd8']]},
 mcl:{l:'#ff7a1a',b:[[92,150,30,'#e8c21a'],[160,132,22,'#cfd3d8'],[132,208,28,'#2a5bd8'],[104,262,22,'#d8d8d8'],[256,150,30,'#cfd3d8'],[256,266,26,'#111'],[352,132,22,'#cfd3d8'],[380,208,28,'#d8262b'],[420,150,28,'#2fbf3a'],[408,262,22,'#2fb8c9'],[96,320,18,'#2fb8c9'],[430,322,16,'#111']]},
 bmw:{l:'#2a8fd8',b:[[88,130,10,'#2fe08a'],[120,128,10,'#2fe08a'],[150,138,10,'#e83030'],[190,160,16,'#222'],[322,160,16,'#222'],[362,138,10,'#7a4bd6'],[392,128,10,'#2f9bff'],[424,130,10,'#2fe08a'],[70,190,10,'#2fe08a'],[70,225,10,'#2fe08a'],[70,260,10,'#2fe08a'],[442,190,10,'#2fe08a'],[442,225,10,'#8e44ad'],[442,260,10,'#2f9bff']]},
 mer:{l:'#cfd3d8',b:[[60,106,14,'#e8c21a'],[130,128,14,'#cfd3d8'],[452,106,14,'#2a5bd8'],[386,128,14,'#d8262b'],[170,230,16,'#1f9e7a'],[342,230,16,'#d8262b'],[156,282,12,'#e07a30']]},
 f1:{l:'#e8c21a',b:[[56,104,16,'#e8c21a'],[98,126,16,'#8e44ad'],[132,172,16,'#2fd0c9'],[64,220,16,'#e0e0e0'],[92,272,16,'#d8262b'],[456,104,16,'#f08a1c'],[414,126,16,'#8e44ad'],[380,172,16,'#e8c21a'],[448,220,16,'#e0e0e0'],[420,272,16,'#111'],[110,322,32,'#e8c21a'],[256,334,34,'#2a8fd8'],[402,322,32,'#2fd0c9']]},
 hyp:{l:'#ff9a1f',b:[[60,118,14,'#2fbf3a'],[104,100,14,'#e8c21a'],[148,108,14,'#e83030'],[364,108,14,'#e8c21a'],[408,100,14,'#f08a1c'],[452,118,14,'#2fbf3a'],[112,262,26,'#f08a1c'],[196,300,26,'#e8e81a'],[316,300,26,'#ff4f9a'],[400,262,26,'#2fe08a']]},
 nas:{l:'#d8262b',b:[]}};
function wheelTex(s){if(IT[s])return IT[s];const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d'),d=IW[s],
  rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()},
  cf=()=>{g.fillStyle='#17191d';g.fill();g.save();g.clip();g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=5;for(let i=-400;i<520;i+=11){g.beginPath();g.moveTo(i,0);g.lineTo(i+384,384);g.stroke()}g.restore()};
  if(s==='nas'){g.strokeStyle='#3a3e45';g.lineWidth=46;g.beginPath();g.arc(256,192,150,0,7);g.stroke();g.lineWidth=34;g.beginPath();g.moveTo(110,192);g.lineTo(402,192);g.moveTo(256,192);g.lineTo(256,338);g.stroke();g.fillStyle='#17191d';g.beginPath();g.arc(256,192,64,0,7);g.fill();g.fillStyle=d.l;g.fillRect(246,30,20,26)}
  else if(s==='aud'){rr(36,70,440,250,96);g.fillStyle='#2c2d30';g.fill();rr(96,104,320,182,56);cf();g.globalCompositeOperation='destination-out';rr(176,150,160,92,30);g.fill();g.globalCompositeOperation='source-over'}
  else{rr(14,70,100,290,44);g.fillStyle='#0f1012';g.fill();rr(398,70,100,290,44);g.fill();g.beginPath();g.moveTo(70,112);g.quadraticCurveTo(256,72,442,112);g.lineTo(442,300);g.quadraticCurveTo(256,350,70,300);g.closePath();cf();g.lineWidth=7;g.strokeStyle='#8a909a';g.stroke();
    if(s!=='f1'&&s!=='hyp'){g.fillStyle='#0a0a0a';g.beginPath();g.arc(256,226,40,0,7);g.fill();g.fillStyle=d.l;g.beginPath();g.arc(256,226,32,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(256,226,15,0,7);g.fill();
      if(s==='mcl'){g.fillStyle=d.l;g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('720S GT3',256,318)}}}
  for(const[x,y,r,col]of d.b){g.fillStyle='#050505';g.beginPath();g.arc(x,y,r+4,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(x-r*.3,y-r*.3,r*.35,0,7);g.fill()}
  return IT[s]=new THREE.CanvasTexture(c)}
function panelTex(s){if(IPT[s])return IPT[s];const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),
  cl={por:['#e8e8e8'],mer:['#d8262b','#e8c21a','#2fbf3a','#2a8fd8'],hyp:['#2fe08a','#2a8fd8','#e8c21a','#b04bd6','#f08a1c','#e83030'],mcl:['#2fe08a','#e8e8e8']}[s],n=s==='hyp'?5:3,m=s==='hyp'?5:4;
  g.fillStyle='#0c0d0f';g.fillRect(0,0,256,256);g.lineWidth=5;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const x=14+i*(228/n),y=14+j*(228/m);g.fillStyle='#14161a';g.strokeStyle=cl[(i*3+j*2)%cl.length];g.beginPath();g.rect(x,y,228/n-10,228/m-10);g.fill();g.stroke()}
  return IPT[s]=new THREE.CanvasTexture(c)}
// layar dasbor / setir: gigi, kecepatan, bar RPM, waktu lap (NASCAR: dua dial analog)
function scrDraw(g,w,h,s,d){const ac={por:'#ffb020',aud:'#3fa9ff',lex:'#4dd6ff',mcl:'#ff7a1a',bmw:'#7ad1ff',mer:'#38e08a',f1:'#27e0d0',hyp:'#ff9a1f',nas:'#ffcc40'}[s]||'#fff';
  g.fillStyle=s==='hyp'?'#1a0f02':'#04070b';g.fillRect(0,0,w,h);g.textBaseline='middle';
  if(s==='nas'){[[.27,d.rpm],[.73,Math.min(1,d.spd/330)]].forEach(([x,v])=>{const cx=w*x,cy=h*.5,r=h*.4;g.strokeStyle='#ddd';g.lineWidth=3;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
      for(let i=0;i<=10;i++){const a=2.36+i*.471;g.beginPath();g.moveTo(cx+Math.cos(a)*r*.82,cy+Math.sin(a)*r*.82);g.lineTo(cx+Math.cos(a)*r*.95,cy+Math.sin(a)*r*.95);g.stroke()}
      const a=2.36+Math.max(0,Math.min(1,v))*4.71;g.strokeStyle='#ff3030';g.lineWidth=4;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*r*.85,cy+Math.sin(a)*r*.85);g.stroke()});
    g.fillStyle=ac;g.textAlign='center';g.font='bold '+h*.3+'px sans-serif';g.fillText(d.gear,w*.5,h*.4);g.font='bold '+h*.16+'px sans-serif';g.fillText(d.spd,w*.5,h*.72);return}
  const n=16;for(let i=0;i<n;i++){g.fillStyle=i/n<d.rpm?(i>n*.8?'#ff3030':i>n*.6?'#ffd030':'#30e060'):'#1c2430';g.fillRect(w*.06+i*(w*.88/n),h*.08,w*.88/n-3,h*.12)}
  // angka dipindah ke bagian atas layar setir (bagian bawah tertutup bodi dan tombol RESET): gigi kiri, kecepatan besar di tengah-kanan
  g.fillStyle=ac;g.textAlign='left';g.font='bold '+h*.34+'px sans-serif';g.fillText(d.gear,w*.07,h*.42);
  g.textAlign='center';g.font='bold '+h*.36+'px sans-serif';g.fillText(d.spd,w*.64,h*.42);g.fillStyle='#8aa';g.font=h*.1+'px sans-serif';g.fillText('km/h',w*.64,h*.62);
  g.textAlign='right';g.fillStyle='#fff';g.font='bold '+h*.13+'px sans-serif';g.fillText(d.lap,w*.94,h*.84)}
function scrTex(s){if(IST[s])return IST[s];const c=document.createElement('canvas');c.width=256;c.height=128;scrDraw(c.getContext('2d'),256,128,s,{spd:0,gear:'N',rpm:.25,lap:'0:00.0'});return IST[s]=new THREE.CanvasTexture(c)}
// geometri padat interior (dasbor, pintu, kerangka, jok, atap) per model; dihitung dari profil kabin tiap mobil
function intGeo(k){if(IC[k])return IC[k];const s=SP[k],y=ISTY[k]||'por',L=[],I={},
  bx=(w,h,d,x,yy,z,c)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,yy,z),c]),
  br=(a,b,r,c)=>{const v=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),g=new THREE.BoxGeometry(r,r,v.length());g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.normalize()),new THREE.Vector3(1,1,1)));L.push([g,c])};
  if(s.f1){Object.assign(I,{ex:0,ey:6.1,ez:-.9,wx:0,wy:5.2,wz:-3.0,ws:1.0});
    bx(2.2,2.6,.7,0,5.0,2.4,0x1a1c20);bx(.5,1.2,1.2,-1.1,6.0,1.8,0x24262b);bx(.5,1.2,1.2,1.1,6.0,1.8,0x24262b);bx(.5,.7,4.6,-1.8,4.55,-.5,0x1a1c20);bx(.5,.7,4.6,1.8,4.55,-.5,0x1a1c20);br([0,4.7,-2.6],[0,5.3,-3.6],.5,0x2a2c31)}
  else{const cw=s.cw||s.w-4.5,xw=s.cp[0][0],hc=s.cp[0][1],x1=s.cp[2][0],rh=s.cp[2][1],x2=s.cp[3][0],xb=s.cp[5][0],hy=y==='hyp',nas=y==='nas',hw=cw/2,
      ex=hy?-1:-cw*.2,ey=rh-(hy?1.05:1.3),ez=-(x1-(x1-x2)*(hy?.55:.32)),dt=Math.min(hc+.3,ey-1.5),
      cg={por:0xb8bcc2,aud:0xe8e8ea,lex:0x9aa0a8,mcl:0x1a1c20,bmw:0x1a1c20,mer:0x2a2c31,hyp:0x1a1c20,nas:0xb8bcc2}[y],
      ac={por:0xd8262b,aud:0x3fa9ff,lex:0xd8262b,mcl:0xff7a1a,bmw:0x2a8fd8,mer:0x38e08a,hyp:0xff9a1f,nas:0xd8262b}[y],
      wz=Math.max(ez-(nas?5.4:4.9),-xw+3.8);
    Object.assign(I,{ex,ey,ez,wx:ex,wy:ey-(nas?2.2:2.1),wz,ws:Math.min(nas?1.22:1,(ez-wz)/4)});
    const fl=hc-2;bx(cw-.6,.3,xw-xb,0,fl,-(xw+xb)/2+.2,0x101114);   // lantai kabin (bodi asli dibuang di kamera cockpit)
    bx(cw-.8,dt-fl,2.3,0,(dt+fl)/2,-xw+1.15,0x15171a);bx(cw-.8,.14,2.3,0,dt+.02,-xw+1.15,ac);   // dasbor + strip aksen warna merek
    bx(cw-1.2,.22,x1-x2+1.4,0,rh-.12,-(x1+x2)/2,0x16181b);   // headliner
    [-1,1].forEach(m=>{bx(.4,hc+.5-fl,xw-xb,m*(hw-.15),(hc+.5+fl)/2,-(xw+xb)/2+.2,0x16181b);   // panel pintu
      br([m*(hw-.35),hc+.2,-xw+.2],[m*(hw-.7),rh-.15,-x1+.1],.14,cg);   // tiang A (rollcage)
      br([m*(hw-.7),rh-.2,-x1+.1],[m*(hw-.7),rh-.2,-x2],.26,cg)});
    br([-hw+.7,rh-.2,-x1+.1],[hw-.7,rh-.2,-x1+.1],.28,cg);
    bx(2.8,3.4,.9,ex,fl+1.9,ez+1.7,0x1c1e22);bx(2.8,.6,2.4,ex,fl+.5,ez+.4,0x1c1e22);bx(2.2,1.3,.8,ex,ey-.2,ez+1.6,0x23262b);   // jok + headrest
    br([ex,I.wy-.3,wz-.4],[ex,fl+1,-xw+1.4],.55,0x0e0f11);   // kolom setir
    Object.assign(I,{sx:ex,sy:dt+.1,sz:-xw+2.15,sw:({por:2.8,aud:1.7,lex:1.7,mcl:2.5,bmw:2.0,mer:2.0,nas:3.4}[y]||0)*.7,px:Math.min(ex+3.0,hw-.8),py:dt+.3,pz:-xw+2.0})}
  return IC[k]={g:mrg(L),I}}
// ===== KOKPIT F1 (3D): setir dengan LCD + tombol + dial, lantai karbon hitam mengikuti dek monokok, bibir kokpit, dasbor depan =====
const FXPF=[[23,1.0],[22.5,1.5],[18,2.0],[11,2.5],[6,3.2],[2.5,4.2],[-3,4.6],[-8,4.2],[-12,3.3],[-15,2.3],[-16,1.0]],   // profil monokok F1 (sama dengan geosF1)
  fxDeck=z=>{const x=-z;let m=-1e9;for(let i=0;i<FXPF.length;i++){const a=FXPF[i],b=FXPF[(i+1)%FXPF.length];if((a[0]-x)*(b[0]-x)<=0&&a[0]!==b[0]){const y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);if(y>m)m=y}}return m>-1e8?m+.6:4.8},   // tinggi permukaan atas monokok (profil + bevel .6)
  FXL=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),FXE=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),
  fxB=(L,w,h,d,x,y,z,c,rx,rz)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);L.push([g,c])},
  fxC=(L,r,l,x,y,z,c)=>{const g=new THREE.CylinderGeometry(r,r,l,12);g.rotateX(Math.PI/2);g.translate(x,y,z);L.push([g,c])};
let FXG=null;
function fxBuild(){if(FXG)return FXG;
  const S=[],W=[],WE=[],CF=0x14161a,CD=0x0d0e10,
    slab=(z0,z1,wd,th,x,dy,c)=>{const y0=fxDeck(z0),y1=fxDeck(z1),l=Math.hypot(z1-z0,y1-y0);fxB(S,wd,th,l,x,(y0+y1)/2+dy,(z0+z1)/2,c,-Math.atan2(y1-y0,z1-z0))},
    btn=(x,y,c,r)=>fxC(WE,r||.17,.2,x,y,.33,c),knob=(x,y,c,r)=>{r=r||.3;fxC(W,r,.45,x,y,.3,0x151517);fxC(WE,r*.66,.08,x,y,.55,c)};
  // lantai kokpit menutup permukaan monokok (mengikuti tanjakan), bibir kokpit, dasbor depan, bahu & sandaran
  [[-5.0,-2.0],[-2.0,2.6]].forEach(q=>{slab(q[0],q[1],2.9,.14,0,.07,CF);[-1,1].forEach(m=>slab(q[0],q[1],.5,.55,m*1.5,.3,CD))});
  slab(-5.4,-4.5,2.7,.6,0,.3,CD);
  [-1,1].forEach(m=>fxB(S,.9,1.5,3.2,m*2.1,5.2,1.9,CF));fxB(S,2.2,2.6,.7,0,5.0,2.4,CF);
  // kolom setir (silinder miring dari bawah setir ke dasbor)
  {const a=new THREE.Vector3(0,fxDeck(-4.0)+.55,-4.0),b=new THREE.Vector3(0,fxDeck(-4.9)+.7,-4.9),v=b.clone().sub(a),l=v.length(),g=new THREE.CylinderGeometry(.2,.2,l,7);
   g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize())));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);S.push([g,0x2a2c30])}
  // setir: pelat karbon persegi, genggaman karet, tombol warna-warni, tiga dial di bawah (koordinat lokal, +z menghadap pengemudi)
  fxB(W,2.7,1.25,.45,0,0,0,0x17181b);
  [-1,1].forEach(m=>{fxB(W,.8,2.0,.85,m*1.55,-.35,.1,0x2a2c30,0,m*.06);fxB(W,.5,.25,.88,m*1.65,.3,.1,0x1d1f22);fxB(W,.5,.25,.88,m*1.62,-.2,.1,0x1d1f22);fxB(W,.5,.25,.88,m*1.58,-.7,.1,0x1d1f22)});
  btn(-1.2,.62,0xffc21a,.17);btn(-.82,.6,0x9b59ff,.17);btn(1.2,.62,0xf08a1a,.17);btn(.82,.6,0x9b59ff,.17);btn(-1.3,.15,0xe0322b,.18);btn(1.3,.15,0x2e86de,.18);
  knob(-1.35,-.28,0xd0a030,.22);knob(1.35,-.28,0xd0a030,.22);knob(-.95,-.65,0xf2d200,.3);knob(0,-.72,0x2e86de,.3);knob(.95,-.65,0x1fb8b0,.3);btn(-.5,-.55,0x2fd0c8,.12);btn(.5,-.55,0xe0322b,.12);
  return FXG={s:mrg(S),w:mrg(W),we:mrg(WE)}}
function mkIntF1(k,full){const G=fxBuild(),g=new THREE.Group(),u={},wp=new THREE.Group(),sp=new THREE.Group(),ey=6.15,ez=-1.85,wz=-4.0,wy=fxDeck(wz)+.85;
  g.scale.set(CSC[0],CSC[1],CSC[2]);g.add(new THREE.Mesh(G.s,FXL));
  sp.add(new THREE.Mesh(G.w,FXL),new THREE.Mesh(G.we,FXE));
  let tx;if(full){const c=document.createElement('canvas');c.width=256;c.height=128;u.cx=c.getContext('2d');u.tx=tx=new THREE.CanvasTexture(c);scrDraw(u.cx,256,128,'f1',{spd:0,gear:'N',rpm:.2,lap:'0:00.0'})}else tx=scrTex('f1');
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(1.45,.9),new THREE.MeshBasicMaterial({map:tx}));sc.position.set(0,.12,.25);sp.add(sc);
  wp.position.set(0,wy,wz);wp.rotation.x=-.5;wp.scale.setScalar(.55);wp.add(sp);g.add(wp);
  u.sp=sp;u.sty='f1';u.sct=0;u.eye=new THREE.Vector3(0,ey*CSC[1],ez*CSC[2]);g.userData=u;g.visible=true;return g}
function mkInt(k,full){if(SP[k].f1)return mkIntF1(k,full);const y=ISTY[k]||'por',G=intGeo(k),I=G.I,g=new THREE.Group(),u={},
  mat=t=>MC[t.uuid]||(MC[t.uuid]=new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.3,side:THREE.DoubleSide})),pn=(w,h,t)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(t)),
  wh=new THREE.Group(),sp=new THREE.Group(),wt=y==='f1'||y==='hyp';
  g.scale.set(CSC[0],CSC[1],CSC[2]);g.add(new THREE.Mesh(G.g,MD));
  wh.position.set(I.wx,I.wy,I.wz);wh.rotation.x=-.4;wh.scale.setScalar(I.ws);wh.add(sp);sp.add(pn(y==='nas'?3.6:3.6,2.7,wheelTex(y)));g.add(wh);
  if(wt||I.sw){const w=wt?(y==='f1'?1.9:1.7):1.9,h=wt?(y==='f1'?1.25:1.15):.95;let sc;
    if(full){const c=document.createElement('canvas');c.width=256;c.height=128;u.cx=c.getContext('2d');u.tx=new THREE.CanvasTexture(c);scrDraw(u.cx,256,128,y,{spd:0,gear:'N',rpm:.2,lap:'0:00.0'});sc=pn(w,h,u.tx)}else sc=pn(w,h,scrTex(y));
    sc.position.set(0,wt?(y==='f1'?.12:.4):.5,.03);sp.add(sc)}
  if(PNL[y]){const p=pn(1.8,1.8,panelTex(y));p.scale.setScalar(.6);p.position.set(I.px,I.py-.3,I.pz);p.rotation.set(-.3,-.6,0);g.add(p)}
  u.sp=sp;u.sty=y;u.sct=0;u.eye=new THREE.Vector3(I.ex*CSC[0],I.ey*CSC[1],I.ez*CSC[2]);g.userData=u;g.visible=!!SP[k].f1;return g}
const GLM=new THREE.MeshPhongMaterial({color:0x030507,transparent:true,opacity:.15,shininess:0,specular:0x000000,depthWrite:false,side:THREE.DoubleSide}),
  GLC=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.01,depthWrite:false,side:THREE.DoubleSide});   // kaca tembus pandang
function mkCar(k,col,ac,num,full,lv){
  const G=geos(k),MDc=full?MD.clone():MD,g=new THREE.Group(),pm=lv&&lv.sp&&lv.sp.length?lvMat(k,lv,col,full):new THREE.MeshPhongMaterial({color:col,shininess:110,specular:0x777777}),am=new THREE.MeshPhongMaterial({color:ac,shininess:90,specular:0x666666}),tl=PH(0x330000,0xff1010),nm=nmat(num);
  g.rotation.order='YXZ';
  g.userData.G=G;g.userData.kk=k;{const mP=new THREE.Mesh(G.P,pm),mA=new THREE.Mesh(G.A,am),mT=new THREE.Mesh(G.T,tl);g.userData.bP=mP;g.userData.bA=mA;g.userData.bT=mT;g.add(mP,mA,(g.userData.dm=new THREE.Mesh(G.D,MDc)),mT,(g.userData.sd=new THREE.Mesh(SDG,SDM)));g.userData.bD=g.userData.dm;if(G.GL){const gl=new THREE.Mesh(G.GL,GLM);gl.renderOrder=1;g.add(gl);g.userData.bG=gl}}
  [-1,1].forEach(s=>{const p=new THREE.Mesh(NPG,nm);p.position.set(s*(SP[k].w/2+.25)*CSC[0],4.6*CSC[1],0);p.rotation.y=s*Math.PI/2;g.add(p)});
  const c2=SP[k].cp;
  if(full){const rf=new THREE.Mesh(NPG,nm);rf.rotation.x=-Math.PI/2;rf.position.set(0,(c2[3][1]+.9)*CSC[1],-(c2[2][0]+c2[3][0])/2*CSC[2]);g.add(rf)}
  g.userData.wh=[];
  if(!full){g.userData.dw=new THREE.Mesh(G.DW,MD);g.add(g.userData.dw)}   // AI jauh: roda statis (hemat), dekat: roda berputar
  WP(k).forEach(p=>{const w=new THREE.Group(),sp=new THREE.Group();w.position.set(p[0],3,p[1]);sp.add(new THREE.Mesh(G.W,MD));w.add(sp);{const rg=new THREE.Mesh(RGG,TRM[1]);rg.position.x=p[0]<0?-1.43:1.43;rg.rotation.y=p[0]<0?-Math.PI/2:Math.PI/2;w.add(rg);(g.userData.rg=g.userData.rg||[]).push(rg)}g.add(w);g.userData.wh.push([w,sp])});
  {const hl=new THREE.Mesh(G.HL,HLM),pool=new THREE.Mesh(POOLG,POOLM),bm=lvBeams(G);hl.visible=pool.visible=false;g.add(hl,pool);bm.forEach(b=>{b.visible=false;g.add(b)});g.userData.lt=[hl,pool,...bm]}
  if(k<6){const sp=SP[k],t2=sp.cp[2],t3=sp.cp[3],bk=sp.bp[sp.bp.length-2],lm=new THREE.MeshBasicMaterial({color:0xffb000}),
    mk=(w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lm);m.position.set(x*CSC[0],y*CSC[1],z*CSC[2]);m.visible=false;g.add(m);return m};
    g.userData.pit=[mk(3.6,.45,1.1,0,(t2[1]+t3[1])/2+.55,-(t2[0]+t3[0])/2),(()=>{const b=mk(1.9,1.8,.5,0,3.3,-sp.bp[sp.bp.length-1][0]+.8);b.material=new THREE.MeshBasicMaterial({color:0xff1a1a});b.visible=true;return b})()]}   // lampu tengah: kedip kuning saat di jalur pit
  g.userData.tl=tl;{const ii=mkInt(k,full);g.add(ii);g.userData.int=ii;g.userData.eye=ii.userData.eye;
  if(full&&SP[k].f1){const u=g.userData;u.clipM=[pm,am,MDc];u.clipM.forEach(m=>{m.clippingPlanes=null});u.cls=[new THREE.Plane(new THREE.Vector3(1,0,0),2.7),new THREE.Plane(new THREE.Vector3(-1,0,0),2.7),new THREE.Plane(new THREE.Vector3(0,0,1),4.2*CSC[2]),new THREE.Plane(new THREE.Vector3(0,-1,0),6.9*CSC[1])];u.cps=[new THREE.Plane(),new THREE.Plane(),new THREE.Plane(),new THREE.Plane()]}
  if(full&&!SP[k].f1){const u=g.userData;u.clipM=[pm,am,MDc];u.clipM.forEach(m=>{m.clippingPlanes=null});u.cl=new THREE.Plane(new THREE.Vector3(0,0,-1),-SP[k].cp[0][0]*CSC[2]+.6);u.cp=new THREE.Plane();u.cls=[u.cl,new THREE.Plane(new THREE.Vector3(0,-1,0),(intGeo(k).I.sy+.05)*CSC[1])];u.cps=[u.cp,new THREE.Plane()]}}return g}
const pitL=(m,on)=>{const p=m.userData.pit;if(!p)return;const f=!!(on&&((performance.now()/220|0)&1));p[0].visible=f;p[1].material.color.setHex(f?0xffb000:0xff1a1a)};

// ===== kelas baru: Hypercar (desain prototipe ungu) dan MotoGP (motor miring di tikungan) =====
const HYP={w:11,tk:15,cw:5.8,mx:4.3,mc:1,tl:3,hd:5.7,sp:10.6,bp:[[19.9,1.0],[19.7,1.7],[18.9,2.5],[17.2,4.0],[15.5,5.3],[13.8,5.8],[10.4,5.9],[-15.2,5.7],[-17.9,5.4],[-18.7,4.4],[-18.8,1.7],[-18.6,1.0]],cp:[[10.4,5.9],[8.4,7.1],[6.0,8.0],[2.2,8.3],[-0.3,7.8],[-2.9,5.8]],wf:-12.4,wr:12.4,wg:[14.5,9.9,20.3,1],nf:-20.75,fm:[[3.0,1.2,0.5,5.6,4.0,0.6,4],[3.4,0.22,1.8,6.7,2.4,1.6,1]],x:[[4.2,4.1,16,0,7.25,10.3,0],[2.4,1.4,3.4,0,9.5,2.0,2],[0.45,1.9,8,0,9.65,13.5,1]],m:[[3.6,3.2,13.5,3.4,6.8,10.8,0]],nn:[[3.8,1.2,10.4,7.4,6.4,12.4,0],[3.8,1.0,8.4,7.4,6.5,-12.4,0]],c:11681732,a:16095771};
SP.push(...([['Phantom LMH 99',0xb23fc4,0xf59a1b,99],['Orchid LMH',0x2e86de,0xffffff,7],['Nova LMH',0xe84393,0x111111,23],['Apex LMH',0x27ae60,0xf1c40f,51]]).map(h=>Object.assign({n:h[0],num:h[3]},HYP,{c:h[1],a:h[2]})));
{const rb=HYP.bp.slice(6),FR={'Phantom LMH 99':[[18.6,1],[18.4,1.8],[17.6,2.8],[16.2,4.2],[14.6,5.4],[13.2,5.9]],'Orchid LMH':[[20.6,.8],[20.5,1.3],[19.6,2],[17.8,3.2],[15.6,4.6],[13.4,5.5]],'Nova LMH':[[20.6,.9],[20.3,1.5],[19.3,2.2],[17.4,3.4],[15.2,4.7],[13.5,5.3]],'Apex LMH':[[19.4,1.4],[19.2,2.4],[18.2,3.6],[16.6,4.9],[14.8,5.8],[12.6,6.2]]},
  NF={'Phantom LMH 99':-19.3,'Orchid LMH':-21.6,'Nova LMH':-21.2,'Apex LMH':-20.1},
  FMS={'Phantom LMH 99':[],'Orchid LMH':[],'Nova LMH':[],'Apex LMH':[]},
  EX={'Phantom LMH 99':[[9.6,.22,1.4,0,.85,-18,2]],'Orchid LMH':[[10,.22,1.5,0,.8,-19.4,2]],'Nova LMH':[[9.4,.2,1.3,0,.8,-19.6,2]],'Apex LMH':[[9.2,.24,1.4,0,.85,-18.4,1]]};
  SP.forEach(s=>{if(FR[s.n]){s.bp=FR[s.n].concat(rb);s.nf=NF[s.n];s.fm=FMS[s.n];s.fc=[[2.4,.4,.4,4.2,2.7,.1,4,'s',1]];s.x=HYP.x.concat(EX[s.n])}})}
const F1S={f1:1,w:15,tk:15.4,tl:3,hd:4.6,nf:-23,wf:-14,wr:14.2,sp:17,wg:[12.5,7.6,19.2,1],bp:[[23,1.0],[22,1.8],[-16,1.0]],cp:[[4.5,3.9],[2.8,4.8],[1,4.6],[-1.5,4.7],[-3.5,4.8],[-5,4.2]],c:0xd8261b,a:0xf5f5f5};
SP.push(...([['RB-01 Apex',0xc0392b,0x1b1d21,16],['SA-02 Silver',0xc9ced4,0x1b1d21,44],['PP-03 Papaya',0xff8000,0x1b1d21,4],['VD-04 Verde',0x006f62,0x1b1d21,14]]).map(h=>Object.assign({n:h[0],num:h[3]},F1S,{c:h[1],a:h[2]})));
const NAS={na:1,w:15.2,tk:13.4,tl:3,hd:5.4,nf:-21.5,wf:-13.5,wr:13.2,sp:15,wg:[14.6,8,19.6,1],bp:[[21,1.3],[20.6,3],[-20.6,1.3]],cp:[[6,6.8],[3,9.4],[.5,11],[-5,11.2],[-9,9.6],[-12,6.9]],c:0x2455c6,a:0x1b1d21};
SP.push(...([['ST-01 Biru',0x2455c6,9],['ST-02 Merah',0xd8261b,24],['ST-03 Kuning',0xf1c40f,48],['ST-04 Putih',0xe8e8e8,5]]).map(h=>Object.assign({n:h[0],num:h[2]},NAS,{c:h[1]})));
SP.push({n:'Aston Martin Vantage GT3',num:7,w:11.7,bp:[[17.3,2.2],[18,2.9,17.4,3.3],[6.5,4.6],[-14.2,4.9],[-16,4.6],[-16,2.2]],cp:[[3,4.7],[-.5,7.2],[-2.5,8.3],[-8.5,8.4],[-12.5,7.2],[-14.3,4.9]],wg:[17,10,14.6],gr:2,c:0x1f8a80,a:0xc8e000},
  {n:'Chevrolet Corvette C8.R GT3',num:81,w:11.9,bp:[[15.8,2.2],[16.5,2.7,15.9,3],[8,3.9],[-14.4,5.2],[-16,4.9],[-16,2.2]],cp:[[8.5,4],[4.5,6.4],[1,7.4],[-5,7.6],[-10.5,6.6],[-14,5.2]],wg:[17.2,10.6,14.8],gr:5,c:0xfdd817,a:0x15171a});
// TUKAR bodi: slot Mercedes (kelas GT3) memakai bodi NASCAR, slot NASCAR (ST-01..04) memakai bodi Mercedes AMG GT3
{const KP=['n','c','a','num'],bd=o=>{const r={};for(const q in o)if(!KP.includes(q))r[q]=o[q];return r},wp=o=>{for(const q in o)if(!KP.includes(q))delete o[q]},mer=bd(SP[0]),nas=bd(SP[14]);
  wp(SP[0]);Object.assign(SP[0],nas,{n:'Mercedes-AMG GT3',a:0x15171a});mer.bl=1;mer.fx=[[8.6,2.3,.5,0,3.2,.95,3],[8.9,.22,.35,0,4.42,.7,6],[8.9,.22,.35,0,2.0,.7,6],[10,.9,.5,0,1.7,.95,3],[8.4,.14,.45,0,1.2,.5,6],[.18,2.0,.3,-3.5,3.2,.75,6],[.18,2.0,.3,-3.0,3.2,.75,6],[.18,2.0,.3,-2.5,3.2,.75,6],[.18,2.0,.3,-2.0,3.2,.75,6],[.18,2.0,.3,-1.5,3.2,.75,6],[.18,2.0,.3,-1.0,3.2,.75,6],[.18,2.0,.3,-0.5,3.2,.75,6],[.18,2.0,.3,0.0,3.2,.75,6],[.18,2.0,.3,0.5,3.2,.75,6],[.18,2.0,.3,1.0,3.2,.75,6],[.18,2.0,.3,1.5,3.2,.75,6],[.18,2.0,.3,2.0,3.2,.75,6],[.18,2.0,.3,2.5,3.2,.75,6],[.18,2.0,.3,3.0,3.2,.75,6],[.18,2.0,.3,3.5,3.2,.75,6],["c",.95,.3,0,3.2,.55,6],["c",.7,.34,0,3.2,.48,3],["c",.2,.36,0,3.2,.45,6]];mer.fm=[[3.8,.6,.5,4.9,4.95,.9,4],[4.1,.3,.5,4.9,5.4,.88,3],[3.2,.12,.5,4.9,4.6,.93,4],[.22,2.5,.35,4.4,3.2,.7,6],["c",.55,.4,6.0,2.5,.9,4],[2.2,1.1,.5,4.6,1.5,.95,3],[.3,1.5,2.6,6.5,2.5,2.2,1]];mer.m=(mer.m||[]).concat([[.9,.14,3.83,1.3,6.62,-15.75,1,-.264],[.9,.14,5.7,1.3,7.27,-11.05,1,-.053],[.9,.14,4.1,1.3,7.57,-6.15,1,-.073]]);
  ['ST-01 Biru','ST-02 Merah','ST-03 Kuning','ST-04 Putih'].forEach((t,q)=>{wp(SP[14+q]);Object.assign(SP[14+q],mer,{n:t,a:q===2?0x15171a:0xf5b800})})}
const MT=[['RS-GP Falcon',0xe8532b,12],['V4 Viper',0xe0233c,25],['Phantom 800',0x7a4bd6,33],['Tempest GP',0xf0b400,41],['Raptor 990',0x2e86de,72],['Comet RR',0x27ae60,93]].map(m=>({n:m[0],c:0x17181c,a:m[1],num:m[2]})),
  veh=i=>i<SP.length?SP[i]:MT[i-SP.length],KD=i=>0,CLK={gt3:[0,1,2,3,4,5,18,19],hyp:[7,8,9],lmp:[6],f1:[10,11,12,13],wec:[0,1,2,3,4,5,18,19,6,7,8,9],nascar:[14,15,16,17],moto:[20,21,22,23,24,25]},
  KO=[[-10.5,0,10.5],[-11.5,0,11.5],[-5,0,5],[-14,-5,5,14],[-10.5,0,10.5]],KR=[8.5,9,4,8,8.5],MS=[1.3,1.03,.26,.8,1.5],MTN=[93,44,25,72,33,41,12,20,5,89,36,63,10,21,46,88,1,9,31,43],CS=[1,1.03,1.03,1.04,1.02],CGR=[1,1.15,1.1,1.4,.98],CAMB=[null,[0,11.5,-3],[0,14.5,2.5],[0,3.6,-12],[0,10.8,-3.4]],
  SPH=new THREE.SphereGeometry(1,10,7),BSD=new THREE.PlaneGeometry(6,18).rotateX(-Math.PI/2).translate(0,.35,0);
let BGC=null;
function bikeGeo(){if(BGC)return BGC;
  const P=[],A=[],D=[],F=[],W=[],S=(L,a,b,c,hx,x,y,z,r)=>ad(L,SPH.clone().scale(a,b,c),hx,x,y,z,r),B=(L,w,h,d,hx,x,y,z,r)=>ad(L,new THREE.BoxGeometry(w,h,d),hx,x,y,z,r),Y=(r,w)=>new THREE.CylinderGeometry(r,r,w,18).rotateZ(Math.PI/2);
  S(P,2.1,1.9,4.6,0,0,5.5,-7.4);S(P,2.3,1.9,5.6,0,0,4.7,-1.4);S(P,1.6,1.4,3.2,0,0,6.9,-1.2);S(P,1.55,1.4,5.2,0,0,6.6,6.2);
  S(A,2.4,.6,4.2,0,0,4.2,-1.6);S(A,.5,.4,3.4,0,0,7.3,-7.6);S(A,1.6,.45,2.4,0,0,7.9,8);S(A,1.35,1.45,2.8,0,0,8.9,-.6,.5);B(A,5,.22,1.5,0,0,8.9,10.2);
  S(D,1.2,1.2,1.35,0xf2f2f2,0,10.9,-3.3);S(D,.95,.55,.8,0x10161c,0,11,-4);B(D,2.3,2.6,.15,0x4a5568,0,8.2,-6.5,.7);
  [-1,1].forEach(m=>{B(A,2.6,.2,1.5,0,m*2.7,5.5,-8.4);B(A,.7,.7,6.1,0,m*1.8,8.3,-5.2,-.55);B(A,1,1,3.4,0,m*1.6,7,.3,-.44);B(A,.9,.9,4.3,0,m*1.85,5.2,.6,.6);
    B(D,.7,.7,7.6,0x15171a,m*1.1,3.4,5.6);B(D,.2,1.5,1.5,0x15171a,m*2.4,8.2,10.2);B(F,.55,6.4,.6,0x9aa0a8,m*1.2,3.2,1.1,.33)});
  B(F,2.8,.35,4.6,0x15171a,0,3.7,-.2);B(F,5,.4,.4,0x15171a,0,6.5,2);ad(F,Y(2.3,.2),0xb0b4ba,.9,0,0);
  ad(W,Y(3.1,1.9),0x151515,0,0,0);ad(W,Y(2.2,2),0xe8452c,0,0,0);for(let q=0;q<3;q++)B(W,2.05,.5,4.4,0x111111,0,0,0,q*Math.PI/3);
  const z=g=>g.scale(1,1,.72);return BGC={P:z(mrg(P)),A:z(mrg(A)),D:z(mrg(D)),F:z(mrg(F)),W:mrg(W),T:new THREE.BoxGeometry(1.8,.5,.3).translate(0,6.8,8.1)}}
function mkBike(col,ac,num,full){
  const G=bikeGeo(),g=new THREE.Group(),nm=nmat(num),tl=PH(0x330000,0xff1010);g.rotation.order='YXZ';
  const bP=new THREE.Mesh(G.P,PH(col,0,100)),bA=new THREE.Mesh(G.A,PH(ac,0,80)),bD=new THREE.Mesh(G.D,MD),lampM=new THREE.Mesh(BHL,window._BLM||(window._BLM=new THREE.MeshPhongMaterial({color:0xf4f4f0,emissive:0x444433,shininess:90})));g.add(bP,bA,bD,new THREE.Mesh(G.T,tl),new THREE.Mesh(BSD,SDM),lampM);
  const pn=(w,x,y,z,ry)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,w),nm);p.position.set(x,y,z);p.rotation.y=ry;g.add(p)};
  pn(2.4,0,5.5,-7.85,Math.PI);pn(2.6,1.6,6.7,4.3,Math.PI/2);pn(2.6,-1.6,6.7,4.3,-Math.PI/2);
  const fa=new THREE.Group(),rg=new THREE.Group(),s1=new THREE.Group(),s2=new THREE.Group();fa.position.set(0,3.1,-6.9);rg.position.set(0,3.1,6.8);
  fa.add(new THREE.Mesh(G.F,MD));s1.add(new THREE.Mesh(G.W,MD));s2.add(new THREE.Mesh(G.W,MD));fa.add(s1);rg.add(s2);g.add(fa,rg);
  {const hl=new THREE.Mesh(BHL,HLM),pool=new THREE.Mesh(POOLG,POOLM);pool.scale.set(.7,1,.9);pool.position.z=8;hl.visible=pool.visible=false;g.add(hl,pool);g.userData={bk:1,G,wh:[[fa,s1],[rg,s2]],tl,lt:[hl,pool],bP,bA,bD,lamp:lampM,ac,col}}return g}
// pause + retire: mobil jalan sendiri ke pit, berhenti di garasi, lalu kembali ke menu
function showP(id){document.querySelectorAll('#pz .sc').forEach(e=>e.hidden=e.id!==id)}
function setPause(v){if((st!=='race'&&st!=='count')||pl.dnf||pl.wd)return;MPP=v&&MP.on?1:0;paused=v&&!MP.on?1:0;pq=0;$('pQ').textContent=MP.on?'KELUAR MULTIPLAYER':'RETIRE';$('pQ').style.display='';$('pPH').style.display=MP.on?'none':'';$('pRS').style.display=MP.on||CAR.on?'none':'';$('askM').hidden=true;$('pRS').textContent='🔁 RESTART RACE';for(const k in ip)ip[k]=0;glr=0;{const ge=$('glr');if(ge)ge.style.opacity=0}$('pz').style.display=v?'flex':'none';showP('p0')}   // multiplayer: balapan tetap jalan (tidak bisa dijeda), menu tetap terbuka
function retire(){if(CAR.on){carDnf();return}paused=0;$('pz').style.display='none';closePit(1);pl.ret=1;retT=0;rt=null;
  if(pl.auto&&pl.rl){const r=pl.rl;r.keep=1;r.need=1;r.svT=999;if(r.pm===3)r.sv=999}$('cd').textContent='RETIRED'}
function retStep(dt){
  if(!rt){const i=pl.i,o0=(pl.x-X[i])*NX[i]+(pl.y-Y[i])*NY[i],f=((pl.x-X[i])*TX[i]+(pl.y-Y[i])*TY[i])/ds,v0=pl.vx*Math.sin(pl.a)-pl.vy*Math.cos(pl.a);
    rt={rt:1,keep:1,k:pl.k,p:pl.pp+f,v:Math.max(0,v0),o:o0,lane:o0,dl:0,dtm:0,ov:0,dg:0,yo:wr(pl.a-Math.atan2(TX[i],-TY[i])),g:pl.g,sht:0,br:0,ro:0,free:0,ni:i,ft:0,vx:0,vy:0,w:0,sk:.8,tl:o0,tk:0,hit:0,ms:0,mx:0,gr:2,er:0,ot:0,df:0,bs:1,fuel:pl.fuel,tire:pl.tire,tw:pl.tw,want:1,pm:0,dn:0,st:0,stl:-1,sx:0,need:0,sv:0,svT:0,ev:0,pw:2,pf:0,col:'#fff',fin:0,x:pl.x,y:pl.y,a:pl.a}}
  aiUpdate(rt,dt,9999,0);
  const i=rt.free?rt.ni:Math.floor(((rt.p%N)+N)%N),vv=cvel(rt);
  pl.x=rt.x;pl.y=rt.y;pl.a=rt.a;pl.vx=vv[0];pl.vy=vv[1];pl.pp=rt.p;pl.i=i;pl.w=rt.free?rt.w:KS[i]*rt.v;pl.br=rt.br;pl.th=0;pl.g=rt.g;pl.rpm=rt.v/GMX[rt.g];pl.ss=0;pl.ax=0;
  for(const c of ai)if(!c.net)aiUpdate(c,dt,rt.o,rt.v);
  if(!MP.on&&String(opt.aicol)!=='0')for(let a=0;a<ai.length;a++)for(let b=a+1;b<ai.length;b++)aiPair(ai[a],ai[b]);
  $('cd').textContent='RETIRED';
  if(rt.pm===3){retT+=dt;if(retT>2.5)toMenu()}}
function buildCars(){
  const L=CLK[opt.cls]||CLK.gt3,mt=opt.cls==='moto';if(!L.includes(opt.car))opt.car=L[0];
  $('cl').innerHTML=L.map(i=>{const c=veh(i);return'<div class="cd" data-car="'+i+'"><i style="background:'+hx(c.c)+'"><u style="background:'+hx(c.a)+'"></u></i><b>'+c.n+'</b></div>'}).join('');
  $('ct').textContent=mt?'Pilih Motor':'Pilih Mobil';$('bk').dataset.go=mt?'mapS':'clsS';buildTeams();applyCar();mark()}
// daftar semua (model,tim) per kelas untuk AI, diurutkan bergilir supaya tim bervariasi
const LVALL={};
function aiLook(e,j){const cl=e.k===4?'n':e.k===3?'f':e.k===1?(opt.cls==='lmp'||e.lp?'l':'h'):'g',ck=cl+(opt.cls==='wec'?'w':''),M=cl==='n'?[14,15,16,17]:cl==='f'?[10,11,12,13]:cl==='l'?[6]:cl==='h'?[7,8,9]:CLK.gt3;
  if(!LVALL[ck]){const L=[];for(let t=0;t<20;t++)M.forEach(m=>{const T=cl==='l'?TEAMS_LMP:teamsOf(m);if(T[t])L.push([m,T[t]]);else if(t===0)L.push([m,T[0]])});LVALL[ck]=L}
  const L=LVALL[ck],it=L[j%L.length];return{k:it[0],t:it[1]}}
// ===== CAHAYA LAMPU: berkas kerucut + genangan cahaya di aspal (pemain & AI) + spotlight asli untuk mobil terdekat =====
const BEAMG=new THREE.CylinderGeometry(20,1.2,170,18,1,true).rotateX(-Math.PI/2).translate(0,0,-85),
 BEAMM=new THREE.MeshBasicMaterial({color:0xfff0c8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,opacity:0,alphaMap:(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#000');g.addColorStop(.45,'#3a3a3a');g.addColorStop(.88,'#a8a8a8');g.addColorStop(1,'#4a4a4a');x.fillStyle=g;x.fillRect(0,0,4,128);return new THREE.CanvasTexture(c)})()});
const BEAMF=BEAMM.clone();BEAMF.opacity=.28;   // berkas lampu jauh saat flash: terang walau siang
const HLF=new THREE.MeshBasicMaterial({color:0xffffff}),LV=()=>Math.max(NL,(WX.F||0)*.85),lOn=u=>u.lm===1||(u.lm!==2&&LV()>.28)||!!u.fo;   // lampu efektif menyala?
function lvBeams(G){G.HL.computeBoundingBox();const b=G.HL.boundingBox,y=(b.min.y+b.max.y)/2,z=b.min.z-.4,xs=b.max.x>3?[-b.max.x*.72,b.max.x*.72]:[0];return xs.map(x=>{const m=new THREE.Mesh(BEAMG,BEAMM);m.position.set(x,y,z);m.rotation.x=.035;m.renderOrder=2;return m})}
const SPL=[0,1,2].map(()=>{const l=new THREE.SpotLight(0xfff1d6,0,420,.6,.85,1);l.target=new THREE.Object3D();return l});let SPON=0,SPT=0;const _sv=new THREE.Vector3(),_st=new THREE.Vector3();
function lightStep(){const now=performance.now();if(now===SPT)return;SPT=now;BEAMM.opacity=((opt.gfx==='med'||opt.gfx==='high')?.04:.07)*Math.max(.35,Math.min(1,LV()*1.3));
  const want=LV()>.28&&(opt.gfx==='med'||opt.gfx==='high');
  if(want!==!!SPON){SPON=want?1:0;for(const l of SPL){if(want)scene.add(l,l.target);else scene.remove(l,l.target)}}
  if(!want){SPU.i.value[0]=SPU.i.value[1]=SPU.i.value[2]=0;return}
  const I=Math.min(1,(LV()-.28)*2.2),c=[],cp=cam.position;
  if(st!=='menu'&&pcar&&!(pcar.userData.hlx)&&lOn(pcar.userData))c.push(pcar);
  const nb=acars.filter(m=>m.visible&&m.userData.lt&&!m.userData.hlx&&lOn(m.userData)).map(m=>[(m.position.x-cp.x)**2+(m.position.z-cp.z)**2,m]).sort((a,b)=>a[0]-b[0]);
  for(const q of nb){if(c.length>=SPL.length)break;c.push(q[1])}
  SPL.forEach((l,i)=>{const m=c[i];if(!m){l.intensity=0;SPU.i.value[i]=0;return}m.updateMatrixWorld();l.position.copy(_sv.set(0,4.5,-20).applyMatrix4(m.matrixWorld));l.target.position.copy(_st.set(0,0,-150).applyMatrix4(m.matrixWorld));l.target.updateMatrixWorld();l.intensity=(i?.4:.6)*I*(m.userData.fo?2:1);SPU.p.value[i].copy(l.position);SPU.d.value[i].copy(l.target.position).sub(l.position).normalize();SPU.i.value[i]=Math.min(.9,l.intensity)})}
let pcar=mkCar(0,SP[0].c,SP[0].a,63,true);scene.add(pcar);
let acars=[];
function rs(){W=innerWidth;SH=innerHeight;renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio||1,window.PRQ||1.5));renderer.setSize(W,SH,false);cam.aspect=W/SH;cam.updateProjectionMatrix()}
addEventListener('resize',rs);rs();
// kontrol
const ip={L:0,R:0,G:0,B:0,U:0,D:0,A:0,V:0,F:0},KM={f:'F',F:'F',ArrowLeft:'L',a:'L',ArrowRight:'R',d:'R',ArrowUp:'G',w:'G',ArrowDown:'B',s:'B',' ':'B',e:'U',E:'U',q:'D',Q:'D',r:'V',R:'V'};
addEventListener('keydown',e=>{const k=KM[e.key];if(k&&!(k==='F'&&pit.on)){ip[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{const k=KM[e.key];if(k)ip[k]=0});
['L','R','G','B','U','D','V','F'].forEach(k=>{const el=$('k'+k),up=()=>{ip[k]=0;el.classList.remove('on')};
  el.onpointerdown=e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}ip[k]=1;el.classList.add('on')};
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=up});
// slide gas/rem (geser jari naik = pedal makin dalam) + mode pindah posisi tombol
let EDIT=0,edFrom='m',edDrag=null;
[['gS','GA','G','gsT'],['bS','BA','B','bsT']].forEach(([id,a,k,t])=>{const el=$(id),f=el.querySelector('i');
  const set=e=>{const r=el.getBoundingClientRect(),v=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));ip[a]=v;ip[k]=v>.02?1:0;ip[t]=1;f.style.height=v*100+'%'};
  el.onpointerdown=e=>{if(EDIT)return;e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}set(e)};
  el.onpointermove=e=>{if(!EDIT&&el.hasPointerCapture&&el.hasPointerCapture(e.pointerId))set(e)};
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{ip[a]=0;ip[k]=0;ip[t]=0;f.style.height='0'}});
const LAY=['kL','kR','kG','kB','kU','kD','kV','kC','kP','kH','kF','wh','gS','bS'],DEFS={};LAY.forEach(id=>DEFS[id]=$(id).getAttribute('style')||'');
function applyLay(){const L=opt.lay||{};for(const id of LAY){const e=$(id);e.setAttribute('style',DEFS[id]);const p=L[id];if(p){e.style.left=Math.round(p[0]*innerWidth)+'px';e.style.top=Math.round(p[1]*innerHeight)+'px';e.style.right='auto';e.style.bottom='auto'}}}
function edOn(){edFrom=st==='menu'?'m':'p';EDIT=1;document.body.classList.add('edit');document.body.classList.remove('inmenu');$('mn').style.display='none';$('pz').style.display='none'}
function edOff(){EDIT=0;edDrag=null;document.body.classList.remove('edit');sv();if(edFrom==='m'){document.body.classList.add('inmenu');$('mn').style.display='flex'}else{$('pz').style.display='flex'}}
addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ed]'))edOn()});
$('edD').onclick=edOff;$('edR').onclick=()=>{opt.lay={};sv();applyLay()};
addEventListener('pointerdown',e=>{if(!EDIT)return;const t=e.target.closest&&e.target.closest('.b,#wh,.sl');if(!t||!LAY.includes(t.id))return;e.preventDefault();e.stopPropagation();const r=t.getBoundingClientRect();edDrag={t,dx:e.clientX-r.left,dy:e.clientY-r.top}},true);
addEventListener('pointermove',e=>{if(!EDIT||!edDrag)return;e.stopPropagation();const t=edDrag.t,r=t.getBoundingClientRect(),x=Math.max(0,Math.min(innerWidth-r.width,e.clientX-edDrag.dx)),y=Math.max(0,Math.min(innerHeight-r.height,e.clientY-edDrag.dy));
  t.style.left=x+'px';t.style.top=y+'px';t.style.right='auto';t.style.bottom='auto';(opt.lay=opt.lay||{})[t.id]=[x/innerWidth,y/innerHeight]},true);
['pointerup','pointercancel'].forEach(v=>addEventListener(v,()=>{edDrag=null},true));
addEventListener('resize',()=>{if(typeof opt!=='undefined')applyLay()});
// state
const COLS=['#c0392b','#2e86de','#f1c40f','#e67e22','#8e44ad'],SK=[.96,.945,.93,.915,.9];
let RR=58,st='menu',pl,ai,cd=0,gt=0,ca=0,best=0,sh=0,res=1,rank=4,paused=0,rt=null,retT=0,pq=0,MPP=0;
const BK='amgm'+(MID==='monza'?'':'_'+MID);
try{best=+localStorage.getItem(BK)||0}catch(_){}
function apos(c){const q=((c.p%N)+N)%N,i=Math.floor(q),j=(i+1)%N,u=q-i;
  let tx=TX[i]+(TX[j]-TX[i])*u,ty=TY[i]+(TY[j]-TY[i])*u;const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;   // pose diinterpolasi: tidak ada loncatan per sampel
  c.x=X[i]+(X[j]-X[i])*u-ty*c.o;c.y=Y[i]+(Y[j]-Y[i])*u+tx*c.o;
  {const ta0=Math.atan2(tx,-ty),La=Math.min(24,(c.v||0)*.24/ds);let ta=ta0;
   if(La>.3){const q2=q+La,i2=Math.floor(q2),ii=i2%N,j2=(ii+1)%N,u2=q2-i2,ux=TX[ii]+(TX[j2]-TX[ii])*u2,uy=TY[ii]+(TY[j2]-TY[ii])*u2;ta=ta0+wr(Math.atan2(ux,-uy)-ta0)*.7}   // moncong menuju titik di depan: mobil sudah memutar sebelum apex
   const d=ta+Math.atan2(c.ov||0,Math.max(c.v,30))+(c.yo||0);
   if(c.ys===undefined||Math.abs(wr(d-c.ys))>.7)c.ys=d;else c.ys+=wr(d-c.ys)*Math.min(1,FD*11);   // yaw dihaluskan: tidak patah/menyamping
   c.a=c.ys}}
const GRW=10,GRS=5,GRL=16;   // jarak baris (sampel), selisih kolom kiri-kanan, offset samping
function reset(){
  crewClear();
  const pk=KD(opt.car),wc=opt.cls==='wec',nH=ENDU.on?21:(wc?Math.round((NAI+1)*.35):Math.round((NAI+1)/2)),nL=wc?(ENDU.on?14:Math.round((NAI+1)*.25)):0,plm=(wc&&pk===1&&opt.car===6)||opt.cls==='lmp'?1:0,isL=s=>(wc&&s>=nH&&s<nH+nL)||opt.cls==='lmp',skd=s=>wc?(s<nH+nL?1:0):(opt.cls==='hyp'||opt.cls==='lmp')?1:opt.cls==='f1'?3:opt.cls==='nascar'?4:opt.cls==='moto'?2:0,ps=Math.min(CAR.on&&CAR.ses==='r'&&CAR.gs>=0?CAR.gs:wc?(pk===1?(plm?nH+3:3):nH+nL+3):PS,NAI),i=(N-4-GRW*(ps>>1)-(ps&1)*GRS+N)%N,o=ps&1?GRL:-GRL;
  pl={x:X[i]+NX[i]*o,y:Y[i]+NY[i]*o,a:Math.atan2(TX[i],-TY[i]),vx:0,vy:0,i,pp:-(4+GRW*(ps>>1)+(ps&1)*GRS),lap:-1,lt:0,tot:0,ss:0,w:0,th:0,br:0,ax:0,g:0,sht:0,rpm:0,su:0,sd:0,fuel:FUEL,tire:TR[+opt.tire]?+opt.tire:1,tw:0,pit:0,sv:0,dn:0,auto:0,rl:null,k:pk,lp:plm,ret:0};closePit(1);STO.fill(0);wxInit();$('spec').hidden=true;clearFx();spI=-1;
  ca=pl.a;ai=[];let c=0;
  for(let s=0;s<=NAI;s++)if(s!==ps){const e={su:aiSu(),p:-(4+GRW*(s>>1)+(s&1)*GRS),v:0,o:s&1?GRL:-GRL,lane:s&1?GRL:-GRL,dl:0,dtm:0,ov:0,dg:0,yo:0,g:0,sht:0,br:0,ro:0,free:0,ni:0,ft:0,vx:0,vy:0,w:0,k:skd(s),lp:isL(s)?1:0,sk:(skd(s)===2?.97+Math.random()*.04:.94+Math.random()*.08)*CS[skd(s)]*(isL(s)?.955:1),tl:s&1?GRL:-GRL,tk:Math.random()*.3,hit:0,ms:0,mx:0,gr:0,er:skd(s)===2?0:Math.random(),ot:0,df:0,bs:1,fuel:FUEL,tire:(r=>r<.3?0:r<.7?1:2)(Math.random()),tw:0,want:0,pm:0,dn:0,st:0,stl:-1,sx:0,need:0,sv:0,svT:0,ev:0,pw:.8+Math.random()*.15,pf:1+Math.random()*.6,col:'hsl('+((s*47)%360)+',70%,55%)',fin:0,x:0,y:0,a:0};apos(e);ai.push(e);c++}
  acars.forEach(m=>scene.remove(m));acars=ai.map((e,j)=>{const m=e.k===2?mkBike(0x17181c,PAL[(j*5+2)%PAL.length],MTN[j%MTN.length],false):(L=>mkCar(L.k,L.t.c,L.t.a,NUMS[j]||(j*13)%88+11,false,L.t))(aiLook(e,j));scene.add(m);return m});
}
function near(px,py,j){let b=1e12,bi=j;for(let d=-30;d<=30;d++){const i=(j+d+N)%N,dx=px-X[i],dy=py-Y[i],q=dx*dx+dy*dy;if(q<b){b=q;bi=i}}return bi}
function begin(){MPP=0;try{PSU=suFx(suGet())}catch(_){}fenceReset();radReset();RPL.fr=[];RPL.acc=0;rpStop();cfg();reset();if(CAR.on)tod=carTod();else if(ENDU.on)tod=startTod();if(MP.on)mpGrid();paused=0;rt=null;retT=0;$('pz').style.display='none';st='count';cd=3.2;$('ov').style.display='none';$('mn').style.display='none';document.body.classList.remove('inmenu')}
$('card').onclick=e=>{if(e.target.id==='go')begin();if(e.target.id==='crN'){toMenu();carNext()}if(e.target.id==='crP'){if(CAR.stage<2)CAR.stage++;carSave();toMenu();show('crS')}if(e.target.id==='mnu')toMenu();if(e.target.id==='rpb')rpStart()};
function finish(){
  st='done';pl.fin=1;if(MP.on)mpSend();setTimeout(()=>{if(CAR.on&&CAR.ses==='r')carRaceRes(res)},0);res=ENDU.on?1+ai.filter(c=>c.p>pl.pp&&sg(c)).length:1+ai.filter(c=>c.fin&&sg(c)).length;
  setTimeout(()=>{$('card').innerHTML='<h1>P'+res+' / '+(ai.filter(sg).length+1)+(opt.cls==='wec'?' <small>'+(pl.lp?'LMP':pl.k===1?'HYPERCAR':'GT3')+'</small>':'')+'</h1><p>'+(ENDU.on?'Lap selesai '+pl.lap+'<br>':'')+'Waktu total '+fmt(pl.tot)+'<br>Putaran tercepat '+(best?fmt(best):'-')+(CAR.on?'<br>Poin +'+(CPT[res-1]||0)+' · total '+CAR.pts:'')+'</p>'+(MP.on?'':CAR.on?'<button id="crN">Lanjut Career</button> ':'<button id="go">Balap lagi</button> ')+'<button id="rpb">▶ Replay</button> <button id="mnu">Menu utama</button>';$('ov').style.display='flex'},1200);
}
// AI realistis: ikut garis balap, rem sampai berhenti di belakang halangan, menghindar, dan bisa hilang kendali saat ditabrak
const KS=[],AO=[];
for(let i=0;i<N;i++)KS.push(wr(AN[(i+5)%N]-AN[(i+N-5)%N])/(10*ds));
for(let i=0;i<N;i++){let s=0;for(let d=-6;d<=6;d++)s+=KS[(i+d+N)%N];AO.push(Math.max(-14,Math.min(14,s/13*1100)))}
const KA=KS.map(Math.abs);
// ===== GARIS BALAP SEJATI: jalur KELENGKUNGAN-MINIMUM di dalam lebar aspal (turunan ke-4 jalur ditekan, multi-skala) =====
// RLO = offset garis balap tiap titik trek, KL = kelengkungan jalur itu, HDL = perubahan arah jalur, KU = kelengkungan yg dipakai AI utk kecepatan tikungan.
// Tikungan landai / S-curve / kink dipotong hampir lurus (tidak perlu rem); hairpin: lebar masuk -> apex dalam -> lebar keluar (radius jalur > radius garis tengah).
const RLO=new Float32Array(N),KL=new Float32Array(N),HDL=new Float32Array(N),KU=new Float32Array(N);
{const LM=TW/2-11,px=new Float64Array(N),py=new Float64Array(N);
 for(let i=0;i<N;i++){px[i]=X[i];py[i]=Y[i]}
 for(const m of [16,8,4,2,1]){for(let it=0;it<260;it++){for(let i=0;i<N;i++){
   const a2=(i-2*m+N*4)%N,a1=(i-m+N*4)%N,b1=(i+m)%N,b2=(i+2*m)%N;
   const dx=px[a2]-4*px[a1]+6*px[i]-4*px[b1]+px[b2],dy=py[a2]-4*py[a1]+6*py[i]-4*py[b1]+py[b2];
   const o=Math.max(-LM,Math.min(LM,RLO[i]-(dx*NX[i]+dy*NY[i])*.07));RLO[i]=o;px[i]=X[i]+NX[i]*o;py[i]=Y[i]+NY[i]*o}}}
 const ang=j=>{const a=(j-1+N)%N,b=(j+1)%N;return Math.atan2(py[b]-py[a],px[b]-px[a])};
 for(let i=0;i<N;i++){KL[i]=Math.abs(wr(ang((i+5)%N)-ang((i-5+N)%N)))/(10*ds);
   const a=(i-10+N)%N,b=(i+10)%N;HDL[i]=wr(Math.atan2(py[b]-py[i],px[b]-px[i])-Math.atan2(py[i]-py[a],px[i]-px[a]));
   KU[i]=Math.min(KA[i],Math.max(KL[i]*1.08,KA[i]*.45))}   // tidak pernah lebih ketat dari garis tengah (aman) dan tidak < 45% nya
}
function aiVT(c,i){const k0=c.k||0,tg=tireGrip(c)*CGR[k0],g=tg*.985*(1-.03*c.fuel/FUEL)*lf(i,c.v),B=(120+.3*c.v)*tg*.84;let v=VCAP[k0];
  for(let j=0;j<32;j+=2){const ib=(i+j+3)%N,vc=cornerV(Math.max(KU[ib],1e-4),g,k0,Math.abs(bkS(ib))*(G0B+55*g));v=Math.min(v,Math.sqrt(vc*vc+2*B*j*ds))}return v}
// tabrakan rigid-body: massa tiap kelas, titik kontak, torsi, gesekan, pantulan. Berlaku pemain<->bot dan bot<->bot
const cm2=(v,m)=>Math.max(-m,Math.min(m,v));
function spin(c,i,vx,vy,w){c.free=1;c.ft=0;c.ni=i;c.vx=vx;c.vy=vy;c.w=cm2(w,5);c.br=1;c.ms=0;c.pm=0;c.st=0;if(c.stl>=0){STO[c.stl]=0;c.stl=-1}}
function kick(c,dvx,dvy,dw){
  if(c===pl){pl.vx+=dvx;pl.vy+=dvy;pl.w=cm2(pl.w+dw,3.5);return}
  if(c.free){c.vx+=dvx;c.vy+=dvy;c.w=cm2(c.w+dw,5);return}
  const v=cvel(c),nx=v[0]+dvx,ny=v[1]+dvy,i=Math.floor(((c.p%N)+N)%N);
  dw*=.6;if(Math.abs(dw)>1.5||Math.hypot(dvx,dvy)>44)spin(c,i,nx,ny,dw);   // kena di sudut belakang / benturan keras = berputar
  else{cset(c,nx,ny);c.yo=(c.yo||0)+cm2(dw*.25,.5);c.hit=.9}
}
// dinding: tiap lingkaran tabrak (hidung, tengah, ekor) dicek terhadap batas, jadi hidung mobil tidak tembus tembok
function wallFit(e,o,j,LM){const k=e.k||0,fN=Math.sin(e.a)*NX[j]-Math.cos(e.a)*NY[j];let best=0,s2=Math.sign(o)||1;
  for(const u of KO[k]){const oc=o+u*fN,p1=oc+KR[k]-LM,p2=-oc+KR[k]-LM;if(p1>best){best=p1;s2=1}if(p2>best){best=p2;s2=-1}}
  return[best,s2]}
function resolve(A,B,soft){
  if((A.gh||0)>0||(B.gh||0)>0||(A.dm&&A.dm.lw>0)||(B.dm&&B.dm.lw>0))return;   // ghost: respawn atau ban lepas
  const ka=A.k||0,kb=B.k||0,TH=KR[ka]+KR[kb];let bd=0,nx=0,ny=0,px=0,py=0;
  for(const u of KO[ka])for(const z of KO[kb]){
    const ax=A.x+Math.sin(A.a)*u,ay=A.y-Math.cos(A.a)*u,bx=B.x+Math.sin(B.a)*z,by=B.y-Math.cos(B.a)*z,ex=ax-bx,ey=ay-by,ed=Math.hypot(ex,ey);
    if(ed<TH&&TH-ed>bd){bd=TH-ed;nx=ex/(ed||1);ny=ey/(ed||1);px=(ax+bx)/2;py=(ay+by)/2}}
  if(bd<=0)return;
  const ma=MS[ka],mb=MS[kb],ia=ma*(ka===2?70:(A===pl?150:260)),ib=mb*(kb===2?70:(B===pl?150:260)),
    va=A===pl?[pl.vx,pl.vy]:cvel(A),vb=B===pl?[pl.vx,pl.vy]:cvel(B),wa=A===pl||A.free?A.w:0,wb=B===pl||B.free?B.w:0,
    rax=px-A.x,ray=py-A.y,rbx=px-B.x,rby=py-B.y,
    rvx=va[0]-wa*ray-(vb[0]-wb*rby),rvy=va[1]+wa*rax-(vb[1]+wb*rbx),vn=rvx*nx+rvy*ny;
  if(vn<0){
    const rna=rax*ny-ray*nx,rnb=rbx*ny-rby*nx,jn=-(1+(soft?.15:.25))*vn/(1/ma+1/mb+rna*rna/ia+rnb*rnb/ib),
      tx=-ny,ty=nx,vt=rvx*tx+rvy*ty,rta=rax*ty-ray*tx,rtb=rbx*ty-rby*tx,
      jt=cm2(-vt/(1/ma+1/mb+rta*rta/ia+rtb*rtb/ib),.3*jn),Jx=nx*jn+tx*jt,Jy=ny*jn+ty*jt;
    kick(A,Jx/ma,Jy/ma,(rax*Jy-ray*Jx)/ia*(soft?.6:1));kick(B,-Jx/mb,-Jy/mb,-(rbx*Jy-rby*Jx)/ib*(soft?.6:1));
    if(A===pl||B===pl)sh=Math.max(sh,Math.min(.45,-vn*.012));hit(A,B,px,py,nx,ny,-vn,soft);
  }
  const sa=mb/(ma+mb),sb=ma/(ma+mb);
  if(A===pl){pl.x+=nx*bd*sa;pl.y+=ny*bd*sa}else cmove(A,nx*bd*sa,ny*bd*sa);
  cmove(B,-nx*bd*sb,-ny*bd*sb);
}
function collide(c){
  if(c.rt||c.pm||c.gone||pl.auto)return;
  if(Math.abs(pl.x-c.x)>48||Math.abs(pl.y-c.y)>48)return;
  resolve(pl,c,0);
}
// mobil AI yang terpental: selip, berputar, melambat, lalu memutar balik ke lintasan
function aiFree(c,dt){
  c.ft+=dt;
  if(c.ret&&c.ft>6&&Math.hypot(c.vx,c.vy)<6){c.gone=1;c.x=c.y=1e7;c.p=-1e6;c.v=0;return}
  if(c.cr){const k=c.cr;k.t+=dt;crashAnim(k,dt);if(k.hit){k.hit=0;c.vx*=.7;c.vy*=.7}rdStep(k.rd,dt);if(k.t>=5){aiRespawn(c);return}}
  const sa=Math.sin(c.a),cb=Math.cos(c.a),ta=Math.atan2(TX[c.ni],-TY[c.ni]),da=wr(ta-c.a);
  let vf=c.vx*sa-c.vy*cb,vl=c.vx*cb+c.vy*sa;
  vl*=Math.exp(-(Math.abs(c.o)>TW/2+18?4.2:Math.abs(c.o)>TW/2+6?2.6:3.2)*(c.cr?(c.cr.h>0?.05:.4):1)*dt);
  const slow=!c.cr&&c.ft>1.2&&Math.hypot(c.vx,c.vy)<20;
  if(slow){c.a+=da*Math.min(1,dt*1.8);c.w*=Math.exp(-6*dt);if(Math.abs(da)<1.3)vf=Math.min(vf+34*dt,16);else vf=Math.max(vf-30*dt,-14)}
  else vf-=Math.sign(vf)*Math.min(Math.abs(vf),85*dt*(c.cr?.3:1));
  c.w*=Math.exp(-(c.cr?1.4:2.4)*dt);if(!c.cr&&c.ft>.2)c.w+=cm2(da*4,4)*dt;c.a+=c.w*dt;
  c.vx=vf*sa+vl*cb;c.vy=-vf*cb+vl*sa;c.x+=c.vx*dt;c.y+=c.vy*dt;
  const j=near(c.x,c.y,c.ni);let d=j-Math.floor(((c.p%N)+N)%N);if(d<-N/2)d+=N;if(d>N/2)d-=N;c.p+=d;c.ni=j;
  c.o=(c.x-X[j])*NX[j]+(c.y-Y[j])*NY[j];
  const LM=LMX(j,c.o,c.pm),wf=c.pm?[Math.abs(c.o)-LM,Math.sign(c.o)]:wallFit(c,c.o,j,LM+6);
  if(wf[0]>0){const s2=wf[1],e=s2*wf[0];c.x-=NX[j]*e;c.y-=NY[j]*e;const nx=-s2*NX[j],ny=-s2*NY[j],vn=c.vx*nx+c.vy*ny;if(vn<0){c.vx-=1.3*vn*nx;c.vy-=1.3*vn*ny;if(vn<-9)wallHit(c,-vn,nx,ny)}c.vx*=.93;c.vy*=.93;c.w*=.7;c.o-=e}
  c.v=Math.hypot(c.vx,c.vy);
  if(!c.cr&&((c.ft>.8&&Math.abs(da)<.6&&c.v<40)||c.ft>6)){c.free=0;c.yo=wr(c.a-ta);c.v=Math.max(0,vf);c.ov=0;c.gr=2.5;c.hit=0;c.tk=0;c.tl=Math.max(-22,Math.min(22,c.o))}
  collide(c);
}
// AI cerdas: cari jalur kosong di seluruh lebar aspal, salip kiri/kanan, hindari pasir; kena pasir = hilang kendali
function lose(c,i){if(c.k===2){bikeCrash(c);if(c.cr)return}c.free=1;c.ft=0;c.ni=i;c.vx=TX[i]*c.v+NX[i]*c.ov;c.vy=TY[i]*c.v+NY[i]*c.ov;c.w=(Math.random()<.5?-1:1)*(1.6+Math.random()*1.8);c.br=1;c.ms=0;c.pm=0;c.st=0;if(c.stl>=0){STO[c.stl]=0;c.stl=-1}}
// ===== LAMPU MANUAL + FLASH (pemain & AI) =====
// lm: 0 AUTO, 1 NYALA terus, 2 MATI. fOn: sedang berkedip. fs: skor spam flash (naik tiap kedip, turun ~1/detik).
// Malam + lampu MATI = mobil tidak "terlihat" oleh AI yang berada di depannya (samping/belakang). Flash membuatnya terlihat lagi & mengganggu/mengusir mobil di depan.
let PLM=0,glr=0;
const hlOk=c=>!(c.dm&&c.dm.hl&&c.dm.hl[0]&&c.dm.hl[1]);   // lampu depan rusak semua = tidak bisa flash
const fTick=(c,dt,on)=>{if(on&&!c.fOn)c.fs=Math.min(8,(c.fs||0)+1);c.fOn=on;c.fs=Math.max(0,(c.fs||0)-dt*1.1)};
function plLights(dt){
  pl.lm=PLM;const hold=ip.F,tn=performance.now();
  if(hold&&!pl.fp)pl.fT=.14;pl.fp=hold;if(pl.fT>0)pl.fT-=dt;   // tap = 1 kedip, tahan = spam ~6x/detik
  fTick(pl,dt,hlOk(pl)&&((hold&&((tn/80|0)&1)===0)||pl.fT>0));
  let g=0;   // silau: AI di belakang yang sedang nge-flash
  if(st==='race'||st==='count'){const po=(pl.x-X[pl.i])*NX[pl.i]+(pl.y-Y[pl.i])*NY[pl.i];
    for(const e of ai){if(!e.fOn||e.gone||e.free||e.pm)continue;let dp=(pl.pp-e.p)%N;if(dp>N/2)dp-=N;else if(dp<-N/2)dp+=N;const d=dp*ds;if(d>3&&d<85&&Math.abs(e.o-po)<22)g=Math.max(g,1-d/85)}}
  glr+=(g*(.45+.55*Math.max(0,Math.min(1,NL)))-glr)*Math.min(1,dt*18);
  {const ge=$('glr');if(ge)ge.style.opacity=glr>.02?Math.min(.8,glr*.95):0}}
function aiUpdate(c,dt,po,pv){
  GMX=GMs[c.k||0];GT=GTs[c.k||0];
  if(c.gone)return;
  if(c.free){aiFree(c,dt);return}
  if(c.pt===undefined){c.pt=.35+Math.random()*.65;c.sg=(Math.random()*3)|0;if(typeof c.pw==='number')c.pw+=c.sg===2?.06:c.sg===1?-.07:0}
  const i=Math.floor(((c.p%N)+N)%N),K=KS[(i+6)%N];let vt=Math.min(aiVT(c,i),VCAP[c.k||0])*c.sk*c.bs*(c.fuel>0?1:.35)*(1-.1*(WX.F||0)-.04*(WX.S?1:0));const sfc=c.pm||pitRd(i,c.o)?[1,0]:surf(c.o,wxL());if(sfc[0]<.8)vt=Math.min(vt,45+110*sfc[0]);if(sfc[1]>.3)c.v*=Math.exp(-(sfc[1]-.25)*dt*.9);if(c.dm&&c.dm.lw)vt=Math.min(vt,c.dm.lw>1?34:46);
  c.hit=Math.max(0,c.hit-dt);c.gh=Math.max(0,(c.gh||0)-dt);c.ms=Math.max(0,c.ms-dt);c.gr=Math.max(0,c.gr-dt);c.tk-=dt;c.ot=Math.max(0,c.ot-dt);c.df=Math.max(0,c.df-dt);
  // bensin dan ban AI habis seiring jarak; AI masuk pit kalau perlu
  c.fuel=Math.max(0,c.fuel-c.v*dt/TL*FUEL/FLAPS);c.tw+=c.v*dt/TL/TR[c.tire].l*wearK(c.tire,WX.wt);
  const FA=CAR.on&&CAR.cls==='f1'&&!MP.on,NBR=[],ob=(p,o2,v2,fo,lmx,fsx,bk)=>{let dp=(p-c.p)%N;if(dp>N/2)dp-=N;else if(dp<-N/2)dp+=N;const d0=dp*ds;if(d0<-90||d0>240)return;
    if(NL>.45&&lmx===2&&!fo&&d0<4&&!(Math.abs(d0)<9&&Math.abs(o2-c.o)<10))return;   // lampu mati di malam hari: AI tidak sadar ada mobil di samping/belakang (kecuali sudah menempel)
    NBR.push([d0,o2,v2,fo,fsx]);
    const g=d0-(FA?42:32)-(bk>.5?(Math.abs(KS[(i+8)%N])>.003?26:14):0),l=o2-c.o;if(bk>.5&&d0>0&&d0<70&&Math.abs(l)<14)vt*=.97;   // sensor rem: mobil depan mengerem (apalagi di tikungan) = beri jarak lebih & kurangi kecepatan lebih awal
    if(g>-14&&g<(FA?190:150)&&Math.abs(l)<(c.pm?9:FA?22:19))vt=Math.min(vt,v2+Math.sqrt((FA?150:170)*Math.max(0,g-6)));
    if(d0>0&&d0<(FA?34:26)&&Math.abs(l)<(c.pm?7:12)&&c.v-v2>(FA?10:8))vt=Math.min(vt,v2*.85)};   // rem darurat anti-tabrak belakang
  // mobil di jalur pit tembus pandang (tanpa tabrakan), jadi tidak dianggap penghalang oleh mobil di trek, begitu pula sebaliknya
  const cg=c.dm&&c.dm.lw>0;   // ghost: bisa ditembus, jadi tidak menghindar/ditunggu
  if(!cg){for(const e of ai)if(e!==c&&!e.gone&&!(e.dm&&e.dm.lw>0)&&!!e.pm===!!c.pm&&!(c.pm&&e.pm===3))ob(e.p,e.o,e.v,e.fOn,e.lm,e.fs,e.br);
  if(!!pl.auto===!!c.pm&&!(c.pm&&pl.rl&&pl.rl.pm===3)&&!(pl.dm&&pl.dm.lw>0))ob(pl.pp,po,Math.max(0,pv),pl.fOn,pl.lm,pl.fs,pl.br)}
  // kadang salah ambil tikungan (terlalu cepat, melebar ke pasir)
  if(!FA&&!c.ms&&!c.gr&&!c.pm&&c.v>60&&Math.abs(K)>.003&&Math.random()<dt*.0005*c.er){c.ms=1.4;c.mx=-Math.sign(K)*43}
  if(c.ms>0)vt*=1.14;
  if(!MP.on&&!c.pm&&pl.tot>15){const gp=c.p-pl.pp;if(gp>120)vt*=1-Math.min(.05,(gp-120)/2400);else if(gp<-120)vt*=1+Math.min(.04,(-gp-120)/1800)}
  {const rem=ENDU.on?Math.max(0,ENDU.T-pl.tot)/ENDU.lt:LAPS-c.p/N;
   if(!c.want&&!c.pm&&((c.tw>=c.pw&&(1-c.tw)*TR[c.tire].l<rem)||(c.fuel<=c.pf&&c.fuel/(FUEL/FLAPS)<rem+.5)||(rem>.7&&wxWrong(c.tire)&&Math.random()<dt*.12)))c.want=1;
   if(!FLG.y)c.yw=0;if(!c.want&&!c.pm&&!c.ms&&rem>1.5&&c.tw>.4){if(c.sg===1&&c.tw>=c.pw-.18&&NBR.some(n=>n[0]>8&&n[0]<80&&Math.abs(n[1]-c.o)<22)&&Math.random()<dt*.15)c.want=1;   // undercut: mobil di depan dekat, masuk pit lebih awal
    else if(FLG.y&&!c.yw){c.yw=1;if(c.tw>.45&&Math.random()<.55)c.want=1}}   // pit murah saat yellow flag
   // masuk pit: ambil stall kosong (stall pemain tidak dipakai AI)
   if(c.want&&!c.ret&&!c.pm&&!c.ms&&pz(i)<18){const oc=[...Array(14).keys()].filter(w=>STO[w]||(w===PST&&pl.auto&&pl.rl&&pl.rl.pm>=2)),mo=oc.length?Math.min(...oc):14,q=[13,12,11,10,9,8,7,5,4,3,2,1,0].find(w=>!STO[w]&&w<mo);
     if(q!==undefined){STO[q]=c;c.stl=q;c.sx=(PZS+STK(q))%N;c.need=1;c.rep=c.rp?(c.dm&&c.dm.lw?35:30):0;c.tt=pfOf(c.k||0).tt;c.ft=pfOf(c.k||0).ft;c.svT=c.rep+c.tt+c.ft;c.nt=(n=>n||(rem<=5?0:rem<=12?1:2))(wxCat(wxL()));c.rd=0;c.tm=0;c.sv=0;c.ev=0;c.pm=1}}
   if(c.pm){
     pitRun(c,dt,vt);
     if(c.ev){c.ev=0;if(c.rp){c.rp=0;repairCar(c)}c.tire=c.nt!=null?c.nt:(n=>n||(rem<=5?0:rem<=12?1:2))(wxCat(wxL()));c.tw=0;c.fuel=FUEL;c.want=0;c.pw=.8+Math.random()*.15+(c.sg===2?.06:c.sg===1?-.07:0);c.pf=1+Math.random()*.6;if(c.stl>=0){STO[c.stl]=0;c.stl=-1}}
     if(aiDone(c))c.fin=1;
     c.br=c.pm===2||c.pm===3?1:0;c.yo*=Math.exp(-3*dt);apos(c);collide(c);
     if(!c.pm){c.ov=0;c.tl=c.o;c.tk=0;c.gr=1}
     return}}
  // slipstream dan dorongan saat menyalip (dipakai frame berikutnya)
  c.bs=1+(c.ot>0?.04:0);for(const n of NBR)if(n[0]>20&&n[0]<80&&Math.abs(n[1]-c.o)<9&&n[2]>=0){c.bs+=.03+.03*(1-(n[0]-20)/60);break}
  // START: bot menahan jalur grid-nya selama ~8 detik pertama supaya tidak serentak ke tengah & saling tabrak; sesudahnya bebas ke mana saja
  const SG=pl.tot<8&&st==='race';if(SG){if(c.gl===undefined)c.gl=c.o;c.tl=c.gl;c.ot=0;c.df=0;c.ms=0}
  // ===== FLASH & LAMPU AI =====
  if(!c.pm&&!SG){
    const tn=performance.now();if(c.fa===undefined){c.fa=Math.random()<.4?1:0;c.sn=Math.random()<.3?1:0;c.yl=.5+Math.random()}   // pengedip / nakal (lampu mati) / mau mengalah
    c.dsT=Math.max(0,(c.dsT||0)-dt);c.yT=Math.max(0,(c.yT||0)-dt);
    // (a) di-flash dari belakang: makin sering di-spam makin cepat menyingkir; spam beruntun = silau (angkat gas + goyang sebentar)
    const fb=NBR.find(n=>n[3]&&n[0]<-3&&n[0]>-95&&Math.abs(n[1]-c.o)<20);
    if(fb){const nr=1-(-fb[0])/95,fs=fb[4]||1;
      if(c.yT<=0&&Math.random()<dt*(.25+.35*Math.min(3,fs))*(.4+.6*nr)*c.yl){c.yT=2.4;c.yd=Math.max(-26,Math.min(26,c.o+(fb[1]>=c.o?-1:1)*(16+Math.random()*7)))}
      if(fs>=3&&nr>.25&&Math.random()<dt*.5*(fs-2))c.dsT=Math.max(c.dsT,.9+Math.random()*.6)}
    if(c.dsT>0){vt*=.9;c.ov+=Math.sin(tn*.012+c.p)*60*dt}
    if(c.yT>0)vt*=.97;
    // (b) AI yang pengedip nge-flash mobil lebih lambat di depannya
    const tg=NBR.find(n=>n[0]>6&&n[0]<85&&Math.abs(n[1]-c.o)<17&&n[2]<c.v+3);
    c.fq=Math.max(0,(c.fq||0)-dt);c.fcd=Math.max(0,(c.fcd||0)-dt);
    if(c.fa&&tg&&c.fq<=0&&c.fcd<=0){c.fq=1.3+Math.random()*1.2;c.fcd=5+Math.random()*7}
    fTick(c,dt,hlOk(c)&&c.fq>0&&((tn/85|0)&1)===0);
    // (c) malam: AI nakal mematikan lampu saat mendekat mobil di depannya dari belakang
    c.lmT=Math.max(0,(c.lmT||0)-dt);if(c.sn&&NL>.45&&NBR.some(n=>n[0]>12&&n[0]<150&&Math.abs(n[1]-c.o)<30))c.lmT=3;
    c.lm=c.lmT>0?2:0}
  // pilih jalur: salip sisi kosong (komit), bertahan menutup jalur penyerang (sekali tiap beberapa detik), tidak menghimpit
  if(!SG&&c.tk<=0&&!c.pm){c.tk=FA?.12+Math.random()*.06:.22+Math.random()*.12;
   if(c.ot<=0){
    const Kn=KS[(i+Math.round(16+c.v*.28))%N],Kc=KS[(i+5)%N],Kp=KS[(i-10+N)%N],lim=TW/2-8;let rl0=RLO[(i+Math.round(8+c.v*.12))%N];
    const rl=Math.max(-lim,Math.min(lim,rl0)),cd=[rl,rl-9,rl+9,rl-18,rl+18,-21,0,21,-28,28];let bc=1e9,bt=rl,att=null,blk=null;
    for(const n of NBR){if(n[0]<-8&&n[0]>-90&&n[2]>c.v-2&&Math.abs(n[1]-c.o)<30&&(!att||n[0]>att[0]))att=n;
      if(n[0]>0&&n[0]<160&&Math.abs(n[1]-c.o)<19&&n[2]<c.v+3&&(!blk||n[0]<blk[0]))blk=n}
    const def=!FA&&att&&c.df<=0&&!blk,Ka=KS[(i+Math.round(10+c.v*.15))%N];
    const ET=st==='race'?Math.max(0,1-pl.tot/30):0,glx=c.gl===undefined?c.o:c.gl;
    for(const x0 of cd){const x=Math.max(-30,Math.min(30,x0));let cost=Math.abs(x-rl)*.5+Math.abs(x-c.tl)*.12+Math.max(0,Math.abs(x)-19)*3+Math.max(0,Math.abs(x)-26)*8+ET*(Math.abs(x-glx)*.6+Math.max(0,12-Math.abs(x))*.9);
      if(def){cost+=Math.abs(x-att[1])*.9;if(Math.abs(Ka)>.003)cost+=Math.abs(x-Math.sign(Ka)*20)*.45}   // bertahan: tutup jalur penyerang & ambil sisi dalam tikungan
      if(blk&&Math.abs(Ka)>.003&&x*Math.sign(Ka)>10)cost-=5*(1-c.pt)*(Math.abs(Ka)>.006?.3:1);
       if(blk&&!def&&Math.abs(Ka)>.0045&&blk[0]<70)cost+=Math.abs(x-rl)*.9*c.pt;   // sabar: di tikungan ikut garis di belakang mobil depan, tidak banting ke sisi lain   // menyerang: terjang sisi dalam tikungan
      for(const n of NBR){const l=Math.abs(x-n[1]),d=n[0];
        if(d>0&&d<230&&l<(FA?23:19))cost+=(230-d)/230*((FA?23:19)-l)*(n[2]<c.v+5?(FA?5:3):1);
        else if(d>-40&&d<=34&&l<(FA?21:17))cost+=((FA?21:17)-l)*(FA?12:5)+(d>-16&&d<16&&l<12?20:0)}   // titik buta: hindari menghimpit mobil di samping
      if(cost<bc){bc=cost;bt=x}}
    if(blk&&Math.abs(bt-c.tl)>6)c.ot=1.6;
    if(def&&Math.abs(bt-c.tl)>6)c.df=3.5;
    c.tl+=Math.max(-8,Math.min(8,bt-c.tl))}}   // pindah jalur halus (maks 8 unit per keputusan), bukan melompat
  if(c.yT>0&&!c.ret&&!c.pm&&!SG)c.tl+=Math.max(-50*dt,Math.min(50*dt,c.yd-c.tl));   // memberi jalan setelah di-flash
  if(c.ret){vt=0;c.tl=c.rs*40;if(c.v<1.5){c.rtm=(c.rtm||0)+dt;if(c.rtm>6){c.gone=1;c.x=c.y=1e7;c.p=-1e6;c.v=0;return}}}
  if(!c.pm&&!c.ms&&st==='race'&&c.su&&!c.gr){   // understeer / oversteer AI: batas grip nyata mengikuti setup mereka
    if(c.gb===undefined)aiFx(c);
    const kd=HDL[i]*.8+HDK[i]*.2,lim=70*tireGrip(c)*CGR[c.k||0]*c.gm*(1-.03*c.fuel/FUEL)*sfc[0]*(c.dm&&c.dm.fb?.93:1)*(1+(c.dfm-1)*.15),
      ex=Math.max(0,((Math.abs(kd)/(20*ds)-DF[c.k||0]*lim/70)*c.v*c.v-.3*lim/70*c.v)/Math.max(10,lim)-1),ub=Math.max(0,Math.min(1,.5-c.gb*5.88)),ob=(1-ub)*(c.v<vt-1?1.6:1);
    if(ex>0&&c.v>30){const out=-Math.sign(kd)*SN;
      c.ov+=out*ex*ub*180*dt;c.v*=Math.exp(-ex*ub*2.2*dt);                       // understeer: depan melebar ke luar, kecepatan terkikis
      c.yo+=Math.sign(kd)*ex*ob*5.5*dt;c.usT=(c.usT||0)+ex*ub*dt;c.osT=(c.osT||0)+ex*ob*dt; // oversteer: belakang bergeser, bodi berputar masuk tikungan
      if(Math.abs(c.yo)>.62&&Math.random()<dt*3){apos(c);lose(c,i);return}}
    c.tuT=(c.tuT||0)+dt;if(c.tuT>14){c.tuT=0;if((c.usT||0)>.25){c.su.fs=Math.max(.1,c.su.fs-.08);c.su.rs=Math.min(.9,c.su.rs+.04)}else if((c.osT||0)>.25){c.su.rs=Math.max(.1,c.su.rs-.08);c.su.fs=Math.min(.9,c.su.fs+.04)}c.usT=c.osT=0;aiFx(c)}}   // AI menyetel ulang suspensinya
  if(FLG.y&&!c.free)vt=Math.min(vt,yzv(i,c));   // yellow flag: AI juga 120 km/j
  if(c.dm&&c.dm.fb)vt*=.9;   // AI tanpa bumper depan = tanpa downforce, lebih lambat
  c.br+=((vt<c.v-(c.br>.5?3:7)?1:0)-c.br)*Math.min(1,dt*8);   // histeresis: rem menyala bila target > ~17 km/j di bawah, mati bila selisih < ~7 km/j
  // transmisi AI selalu otomatis: 6 gigi, torsi dan rev limiter sama dengan pemain
  c.sht=Math.max(0,c.sht-dt);
  if(c.sht<=0){if(c.v/GMX[c.g]>.955&&c.g<GMX.length-1){c.g++;c.sht=SHU[c.k||0]}else if(c.g>0&&c.v<GMX[c.g-1]*.86){c.g--;c.sht=SHD[c.k||0]}}
  const rp=c.v/GMX[c.g],pw=(c.sht>0||rp>=1?0:thr(c.k||0,c.v,rp,c.g,tireGrip(c)));
  {const er=c.v-vt,bk0=Math.max(0,Math.min(1,(er-.6)/1.6)),tp0=Math.max(0,Math.min(1,(vt-c.v+.6)/1.2)),pb=c.bk||0,pt=c.tp===undefined?1:c.tp;   // pedal: rem & gas proporsional + ramp, bukan loncat ke kecepatan target
   c.bk=pb+(bk0-pb)*Math.min(1,dt*(bk0>pb?18:9));c.tp=pt+(tp0-pt)*Math.min(1,dt*10);
   c.v=Math.max(0,c.v+(c.air?0:1)*(c.tp*pw-c.bk*(120+.35*c.v)*tireGrip(c)*CGR[c.k||0])*dt-(60*(H[(i+1)%N]-H[i])/ds+DG[c.k||0]*c.v*c.v+sfc[1]*c.v*.8)*dt)}
  c.p+=c.v*dt/ds;if(aiDone(c))c.fin=1;
  // setelah ditabrak kontrol lateral dilonggarkan sebentar, jadi mobil benar-benar terdorong
  const hg=c.hit>0,OM=58;
  if(c.pm){c.o+=(PO[i]-c.o)*Math.min(1,dt*8);c.ov=0}else{c.ov+=((c.ms>0?c.mx:c.tl)-c.o)*(hg?1.5:6*Math.max(.45,sfc[0]))*(c.air?.1:1)*dt;c.ov*=Math.exp(-(hg?1.6:4.8)*dt);c.ov=Math.max(-32,Math.min(32,c.ov));{const fe=!c.pm&&fz(i),hi=fe&&PSD>0?FL:OM,lo=fe&&PSD<0?FL:OM;c.o=Math.max(-lo,Math.min(hi,c.o+c.ov*dt))}}
  if(Math.abs(c.o)>=OM-.5&&!c.pm)c.v*=Math.exp(-1.6*dt);   // gesek dinding
  if(sfc[0]<.8&&!c.pm){const sl=(1-sfc[0])*(1+wxL()*.8),sp=Math.min(1,c.v/90),tn=performance.now();c.yo+=(Math.sin(tn*.0071+c.p*.9)+Math.sin(tn*.0123+c.o*.3))*.5*sl*sp*dt*2.4;c.ov+=Math.sin(tn*.0053+c.p*.37)*sl*sp*dt*16;if(Math.abs(c.o)>TW/2+2&&c.ms<=0&&c.hit<=0)c.tl=Math.sign(c.o)*(TW/2-10)}   // terlalu kencang di rumput = tergelincir
  c.yo*=Math.exp(-3*dt);c.ro+=(KS[i]*c.v*c.v*.0004-c.ro)*Math.min(1,dt*5);
  apos(c);collide(c);
}
// tabrakan antar AI: lembut (impuls dibatasi), tidak memicu spin, supaya tidak rusuh
function cvel(c){if(c.free)return[c.vx,c.vy];const i=Math.floor(((c.p%N)+N)%N);return[TX[i]*c.v+NX[i]*c.ov,TY[i]*c.v+NY[i]*c.ov]}
function cset(c,vx,vy){if(c.free){c.vx=vx;c.vy=vy;return}const i=Math.floor(((c.p%N)+N)%N);c.v=Math.max(0,vx*TX[i]+vy*TY[i]);c.ov=Math.max(-30,Math.min(30,vx*NX[i]+vy*NY[i]))}
function cmove(c,dx,dy){if(c.free){c.x+=dx;c.y+=dy;return}const i=Math.floor(((c.p%N)+N)%N);c.o=Math.max(-44,Math.min(44,c.o+dx*NX[i]+dy*NY[i]));c.p+=(dx*TX[i]+dy*TY[i])/ds}
function aiPair(a,b){if(a.pm||b.pm||a.gone||b.gone)return;if(Math.abs(a.x-b.x)>48||Math.abs(a.y-b.y)>48)return;resolve(a,b,1)}
// ===== SOFT BODY · BAN LEPAS · BUMPER/LAMPU/SPOILER COPOT · MOTOGP CRASH + RAGDOLL =====
const rnd=(a,b)=>a+Math.random()*(b-a),DEB=[],ZDS=[];let spI=-1;
const ciOf=c=>c===pl||c.rt?pl.i:c.free?c.ni:Math.floor(((c.p%N)+N)%N),
  meshOf=c=>c===pl||c.rt?pcar:(acars[ai.indexOf(c)]||null),KI={};
function kinfo(k){if(KI[k])return KI[k];const G=geos(k),s=SP[k];let zn=1e9,zr=-1e9;for(const g of[G.P,G.A,G.D]){g.computeBoundingBox();zn=Math.min(zn,g.boundingBox.min.z);zr=Math.max(zr,g.boundingBox.max.z)}
  const cp=s.cp||[[4,5],[-4,5]],ce=q=>q.length>2?q[2]:q[0];return KI[k]={zn,zr,f1:!!s.f1,na:!!s.na,cf:-cp[0][0]*CSC[2],cb:-ce(cp[cp.length-1])*CSC[2],hw:(s.w||11.5)/2*CSC[0],yS:s.f1?3.4:s.na?6.1:(s.hd||7)*CSC[1]+1}}
// daerah bagian yang bisa lepas (pusat segitiga di ruang lokal mobil; depan = z negatif)
const PRED={
  fb:I=>(x,y,z,r,g,b)=>z<I.zn+(I.f1?4.5:5.4)&&y<(I.f1?4.2:6.2)&&!(r>.9&&g>.9&&b>.8&&Math.abs(x)>1.2),
  hd:I=>(x,y,z)=>z>I.zn+5.4&&z<I.cf+1&&y>3&&Math.abs(x)<I.hw-2.2,
  tk:I=>(x,y,z)=>z>I.cb-1&&z<I.zr-5.6&&y>3&&y<7.6&&Math.abs(x)<I.hw-2.2,
  fd:(I,s)=>(x,y,z)=>z>I.zn+5.4&&z<I.cf+1&&y>3&&Math.abs(x)>=I.hw-2.2&&(s>0?x>=0:x<0),
  dr:(I,s)=>(x,y,z)=>z>I.cf+1&&z<I.cb-1&&y>2.6&&y<7.4&&Math.abs(x)>I.hw-1.7&&(s>0?x>=0:x<0),
  rb:I=>(x,y,z)=>z>I.zr-(I.f1?4:5)&&y<(I.f1?3.3:I.na?6.2:5.8),
  sp:I=>(x,y,z)=>z>I.zr-(I.f1?6:5.5)&&y>=(I.f1?3.3:I.yS),
  hl:(I,s)=>(x,y,z,r,g,b)=>z<I.zn+8&&(s>0?x>=0:x<0)&&r>.9&&g>.9&&b>.8,
  sd:s=>(x)=>s>0?x>=0:x<0,
  wh:wp=>(x,y,z)=>Math.abs(x-wp[0])<1.9&&Math.hypot(y-3,z-wp[1])<3.2};
const ZDA=(x,y,z)=>(Math.abs(x)>1&&y>4.6&&y<9.6&&z<3.2&&z>-5.2)||(Math.abs(x)<1.6&&y>8.2&&z<1.5&&z>-3.5),ZDD=(x,y)=>y>10;
function cutGeo(g,pred){const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,L=(p.length/9)|0,kp=[],kn=[],kc=[],op=[],on=[],oc=[],uv=g.attributes.uv?g.attributes.uv.array:null,ku=[],ou=[];
  for(let t=0;t<L;t++){const i=t*9,hit=pred((p[i]+p[i+3]+p[i+6])/3,(p[i+1]+p[i+4]+p[i+7])/3,(p[i+2]+p[i+5]+p[i+8])/3,(c[i]+c[i+3]+c[i+6])/3,(c[i+1]+c[i+4]+c[i+7])/3,(c[i+2]+c[i+5]+c[i+8])/3),A=hit?op:kp,B=hit?on:kn,C=hit?oc:kc;
    for(let j=0;j<9;j++){A.push(p[i+j]);B.push(n[i+j]);C.push(c[i+j])}if(uv){const U=hit?ou:ku;for(let j=0;j<6;j++)U.push(uv[t*6+j])}}
  if(!op.length)return[g,null];
  const mk=(a,b,d,e)=>{const q=new THREE.BufferGeometry();if(e&&e.length)q.setAttribute('uv',new THREE.Float32BufferAttribute(e,2));q.setAttribute('position',new THREE.Float32BufferAttribute(a,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(b,3));q.setAttribute('color',new THREE.Float32BufferAttribute(d,3));return q};
  return[mk(kp,kn,kc,ku),mk(op,on,oc,ou)]}
// ===== SOFT BODY v2 (mirip BeamNG): mesh bodi dirapatkan, tiap titik jadi pegas elastis-plastis =====
// tumbukan memberi impuls -> bodi bergetar -> sebagian bengkok permanen (plastis); zona crumple lunak, kabin kaku; lipatan akordeon + kerutan; penyok menumpuk
const SBL=3.2,SBT=3600,SBC={},SBK=['bP','bA','bD','bG','dw','bT','hlm'],SBA=new Set(),SBH=(x,y,z)=>.5+.25*Math.sin(x*.55+y*.4+1.3)*Math.cos(z*.45-y*.3)+.25*Math.sin(z*.38+x*.31+Math.sin(y*.6));
// pecah sisi yang lebih panjang dari SBL. keputusan per-SISI (bukan per segitiga) jadi tetangga selalu ikut terbelah dan tidak ada retakan
const SBTB=[0,[[0,3,2],[3,1,2]],[[0,1,4],[0,4,2]],[[3,1,4],[0,3,4],[0,4,2]],[[0,1,5],[5,1,2]],[[5,0,3],[3,1,2],[3,2,5]],[[4,2,5],[0,1,4],[0,4,5]],[[0,3,5],[3,1,4],[5,4,2],[3,4,5]]];
function subdiv(g,skip){if(g.index)g=g.toNonIndexed();
  const at=g.attributes,names=Object.keys(at),sz=names.map(n=>at[n].itemSize),off=[];let S=0;sz.forEach(s=>{off.push(S);S+=s});
  const pi=off[names.indexOf('position')],nI=names.indexOf('normal'),cnt=at.position.count,L2=SBL*SBL;let F=new Float32Array(cnt*S);
  names.forEach((n,q)=>{const a=at[n].array;for(let v=0;v<cnt;v++)for(let c=0;c<sz[q];c++)F[v*S+off[q]+c]=a[v*sz[q]+c]});
  const T=S*3,V=new Float32Array(S*6),d2=(a,b)=>{const x=F[a+pi]-F[b+pi],y=F[a+pi+1]-F[b+pi+1],z=F[a+pi+2]-F[b+pi+2];return x*x+y*y+z*z},
    mid=(o,a,b)=>{for(let i=0;i<S;i++)V[o+i]=(F[a+i]+F[b+i])*.5;if(nI>=0){const n=o+off[nI],l=Math.hypot(V[n],V[n+1],V[n+2])||1;V[n]/=l;V[n+1]/=l;V[n+2]/=l}};
  for(let pass=0;pass<6;pass++){const nT=F.length/T,mk=new Uint8Array(nT);let tot=0,ch=0;
    for(let t=0;t<nT;t++){const a=t*T,b=a+S,c=b+S;let m=0;
      if(!(skip&&skip((F[a+pi]+F[b+pi]+F[c+pi])/3,(F[a+pi+1]+F[b+pi+1]+F[c+pi+1])/3,(F[a+pi+2]+F[b+pi+2]+F[c+pi+2])/3))){if(d2(a,b)>L2)m|=1;if(d2(b,c)>L2)m|=2;if(d2(c,a)>L2)m|=4}
      mk[t]=m;tot+=m?SBTB[m].length:1;if(m)ch=1}
    if(!ch)break;const O=new Float32Array(tot*T);let w=0;
    for(let t=0;t<nT;t++){const m=mk[t],a=t*T;
      if(!m){O.set(F.subarray(a,a+T),w);w+=T;continue}
      for(let i=0;i<T;i++)V[i]=F[a+i];if(m&1)mid(S*3,a,a+S);if(m&2)mid(S*4,a+S,a+S*2);if(m&4)mid(S*5,a+S*2,a);
      for(const tr of SBTB[m])for(let k=0;k<3;k++){O.set(V.subarray(tr[k]*S,tr[k]*S+S),w);w+=S}}
    F=O;if(F.length/T>SBT)break}
  const o=new THREE.BufferGeometry(),nv=F.length/S;
  names.forEach((nm,q)=>{const a=new Float32Array(nv*sz[q]);for(let v=0;v<nv;v++)for(let c=0;c<sz[q];c++)a[v*sz[q]+c]=F[v*S+off[q]+c];o.setAttribute(nm,new THREE.BufferAttribute(a,sz[q]))});return o}

// subdivisi dihitung SEKALI per model mobil lalu di-clone; dipanaskan diam-diam di background (1 bagian per 350 ms) supaya tabrakan pertama tidak lag
function sbSubOf(u,k,geo){const W=WP(u.kk),ck=u.kk+k;return SBC[ck]||(SBC[ck]=subdiv(geo,k==='dw'?(x,y,z)=>W.some(w=>Math.abs(x-w[0])<1.9&&Math.hypot(y-3,z-w[1])<3.2):null))}
setInterval(()=>{try{if(st!=='race')return;for(const m of[pcar].concat(acars||[])){const u=m&&m.userData;if(!u||u.own||u.bk||u.kk==null)continue;
  for(const k of SBK){const me=k==='hlm'?u.lt&&u.lt[0]:u[k];if(me&&me.geometry&&me.geometry.attributes.color&&!SBC[u.kk+k]){sbSubOf(u,k,me.geometry);return}}}}catch(e){}},150);
// geometri bersama diklon + dirapatkan per mobil begitu pertama kali rusak
function ownGeo(m){const u=m.userData;if(u.own)return;u.own=1;u.og={};u.hlm=u.lt&&u.lt[0];
  const W=!u.bk&&u.kk!=null?WP(u.kk):null,wv=(x,y,z)=>W.some(w=>Math.abs(x-w[0])<1.9&&Math.hypot(y-3,z-w[1])<3.2);
  for(const k of['bP','bA','bD','bG','bT','dw','hlm']){const me=u[k];if(me&&me.geometry&&me.geometry.attributes.color){u.og[k]=me.geometry;me.geometry=u.bk?me.geometry.clone():(u.kk!=null?sbSubOf(u,k,me.geometry).clone():subdiv(me.geometry,k==='dw'&&W?wv:null))}}}
function restoreCar(m){const u=m.userData;if(u.bay){u.bay.f.visible=u.bay.r.visible=false}if(u.greys){u.greys.forEach(q=>{m.remove(q);q.geometry.dispose()});u.greys=null}if(u.own){for(const k in u.og){const me=u[k];if(me){me.geometry.dispose();me.geometry=u.og[k]}}u.own=0;u.og=null}u.sb=null;SBA.delete(m);u.lw=null;u.hlx=0;if(u.lamp)u.lamp.visible=true}
function sbGet(m,key){const u=m.userData,me=u[key];if(!me||!me.geometry||!me.geometry.attributes.position)return null;const g=me.geometry;u.sb=u.sb||{};const s=u.sb[key];if(s&&s.g===g)return s;
  const pa=g.attributes.position,n=pa.count;return u.sb[key]={g,pa,na:g.attributes.normal,n,B:new Float32Array(pa.array),D:new Float32Array(n*3),V:new Float32Array(n*3),P:new Float32Array(n*3),on:new Uint8Array(n),fl:new Uint8Array((n/3)|0),act:[]}}
const dmNew=()=>({h:0,z:[0,0,0,0],wl:[0,0,0,0],lw:0,pull:0,fb:0,rb:0,sp:0,hl:[0,0],tl:[0,0],lp:0,ask:0,
  th:{fb:rnd(.7,1.4),rb:rnd(.7,1.4),sp:rnd(.4,1),hl:[rnd(.35,.9),rnd(.35,.9)],tl:[rnd(.35,.9),rnd(.35,.9)],lp:rnd(.4,.9)}});
// tumbukan: titik di sekitar kontak dapat impuls ke arah dorong (dx,dz = ke dalam bodi). lipatan akordeon tegak lurus arah dorong + kerutan acak
function dent(m,lx,lz,dx,dz,sev,cap){ownGeo(m);const u=m.userData,R=6+sev*7,SPD=12+sev*60,ph=Math.random()*6.283,fq=.7+Math.random()*.3,W=!u.bk&&u.kk!=null?WP(u.kk):null;
  for(const key of SBK){const s=sbGet(m,key);if(!s)continue;const B=s.B,P=s.P,V=s.V,wk=key==='dw'?W:null;let any=0;s.dm=cap||0;
    for(let i=0;i<s.n;i++){const j=i*3,x=B[j]+P[j],y=B[j+1]+P[j+1],z=B[j+2]+P[j+2],dd=(x-lx)*(x-lx)+(z-lz)*(z-lz);if(dd>=R*R)continue;const d=Math.sqrt(dd);
      let f=1-d/R;f*=Math.sqrt(f);f*=(1-Math.min(.6,Math.max(0,(y-5)/9)))*(Math.abs(z)>11?1.4:1);if(f<.003)continue;
      if(wk&&wk.some(w=>Math.abs(x-w[0])<1.9&&Math.hypot(y-3,z-w[1])<3.2))continue;
      const t=x*dx+z*dz,im=SPD*f*(1+.35*Math.sin(t*fq+ph)),h1=SBH(B[j],B[j+1],B[j+2]),h2=SBH(B[j+2],B[j],B[j+1]);
      V[j]+=dx*im+(h1-.5)*im*.22;V[j+2]+=dz*im+(h2-.5)*im*.22;V[j+1]+=(h1-h2)*im*.1+(y>5.5?im*.2:0);
      if(!s.on[i]){s.on[i]=1;s.act.push(i)}any=1}
    if(any)SBA.add(m)}}
// satu langkah simulasi: pegas (K) + redaman (C); lewat batas luluh (Y) selisih mengalir jadi bengkok permanen (RT); DM = penyok maksimum
function sbSim(s,dt){const B=s.B,D=s.D,V=s.V,P=s.P,pa=s.pa,A=pa.array,act=s.act,fl=s.fl,tl=[],K=380,C=9,Y=.28,RT=7,DM=s.dm||5,n=Math.max(1,Math.min(2,Math.ceil(dt*120))),h=dt/n;
  for(let q=act.length-1;q>=0;q--){const i=act[q],j=i*3;let dx=D[j],dy=D[j+1],dz=D[j+2],vx=V[j],vy=V[j+1],vz=V[j+2],px=P[j],py=P[j+1],pz=P[j+2];
    for(let k=0;k<n;k++){vx+=(-K*(dx-px)-C*vx)*h;vy+=(-K*(dy-py)-C*vy)*h;vz+=(-K*(dz-pz)-C*vz)*h;dx+=vx*h;dy+=vy*h;dz+=vz*h;
      const fx=dx-px,fy=dy-py,fz=dz-pz,e=Math.sqrt(fx*fx+fy*fy+fz*fz);
      if(e>Y){const r=(1-Y/e)*Math.min(1,RT*h),inc=r*e;px+=fx*r+(SBH(B[j],B[j+1],B[j+2])-.5)*inc*.2;py+=fy*r+(SBH(B[j+1],B[j+2],B[j])-.5)*inc*.12;pz+=fz*r+(SBH(B[j+2],B[j],B[j+1])-.5)*inc*.2}
      let L=Math.sqrt(dx*dx+dy*dy+dz*dz);if(L>DM){const g=DM/L;dx*=g;dy*=g;dz*=g;vx*=.4;vy*=.4;vz*=.4}
      L=Math.sqrt(px*px+py*py+pz*pz);if(L>DM*.95){const g=DM*.95/L;px*=g;py*=g;pz*=g}}
    const fin=vx*vx+vy*vy+vz*vz<.04&&(dx-px)*(dx-px)+(dy-py)*(dy-py)+(dz-pz)*(dz-pz)<.001;
    if(fin){dx=px;dy=py;dz=pz;vx=vy=vz=0}
    D[j]=dx;D[j+1]=dy;D[j+2]=dz;V[j]=vx;V[j+1]=vy;V[j+2]=vz;P[j]=px;P[j+1]=py;P[j+2]=pz;A[j]=B[j]+dx;A[j+1]=B[j+1]+dy;A[j+2]=B[j+2]+dz;
    const t=(i/3)|0;if(!fl[t]){fl[t]=1;tl.push(t)}
    if(fin){s.on[i]=0;act[q]=act[act.length-1];act.pop()}}
  const N=s.na.array;for(const t of tl){fl[t]=0;const i=t*9,ux=A[i+3]-A[i],uy=A[i+4]-A[i+1],uz=A[i+5]-A[i+2],vx=A[i+6]-A[i],vy=A[i+7]-A[i+1],vz=A[i+8]-A[i+2];
    let cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;const l=Math.hypot(cx,cy,cz);if(l<1e-9)continue;cx/=l;cy/=l;cz/=l;if(cx*N[i]+cy*N[i+1]+cz*N[i+2]<0){cx=-cx;cy=-cy;cz=-cz}
    for(let k=0;k<9;k+=3){N[i+k]=cx;N[i+k+1]=cy;N[i+k+2]=cz}}
  pa.needsUpdate=true;s.na.needsUpdate=true}
function sbSettle(s){const A=s.pa.array,B=s.B,P=s.P,D=s.D,V=s.V;for(const i of s.act){const j=i*3;D[j]=P[j];D[j+1]=P[j+1];D[j+2]=P[j+2];V[j]=V[j+1]=V[j+2]=0;A[j]=B[j]+P[j];A[j+1]=B[j+1]+P[j+1];A[j+2]=B[j+2]+P[j+2];s.on[i]=0}s.act.length=0;s.pa.needsUpdate=true}
let SBF=0;function sbStep(dt){if(!SBA.size)return;dt=Math.min(dt,.05);SBF++;const many=SBA.size>2;for(const m of SBA){const ai=many&&m!==pcar,far=m!==pcar&&(!m.visible||(m.position.x-RF.x)**2+(m.position.z-RF.y)**2>(many?2.5e4:9e4));if(ai&&!far&&(SBF&1))continue;const u=m.userData,dt2=ai?dt*2:dt;let live=0;
  if(u.sb)for(const key in u.sb){const s=u.sb[key],me=u[key];if(!me||me.geometry!==s.g){delete u.sb[key];continue}if(s.act.length){if(far)sbSettle(s);else{sbSim(s,dt2);live+=s.act.length}}}
  if(!live)SBA.delete(m)}}
// puing: bagian yang lepas jadi benda sendiri (terlempar, memantul, meluncur)
function spawnDebris(m,parts,c,kick){if(!parts.length)return;m.updateMatrixWorld(true);const bb=new THREE.Box3(),cen=new THREE.Vector3();
  parts.forEach(p=>{p[1].computeBoundingBox();bb.union(p[1].boundingBox)});bb.getCenter(cen);
  const grp=new THREE.Group();parts.forEach(p=>{p[1].translate(-cen.x,-cen.y,-cen.z);grp.add(new THREE.Mesh(p[1],p[0].material))});
  grp.rotation.order='YXZ';grp.rotation.copy(m.rotation);const wp=m.localToWorld(cen.clone());grp.position.copy(wp);scene.add(grp);
  const v=c===pl||c.rt?[pl.vx,pl.vy]:cvel(c),s=Math.hypot(v[0],v[1]),an=Math.random()*6.283,ks=kick||1;
  DEB.push({g:grp,x:wp.x,y:wp.z,h:wp.y,vx:v[0]*.8+Math.cos(an)*rnd(8,26)*ks,vy:v[1]*.8+Math.sin(an)*rnd(8,26)*ks,vh:rnd(6,22)+s*.08,wx:rnd(-9,9),wy:rnd(-5,5),wz:rnd(-9,9),t:0,r:1.2,i:ciOf(c)});
  while(DEB.length>80){const d=DEB.shift();scene.remove(d.g)}}
function debStep(dt){for(let q=DEB.length-1;q>=0;q--){const d=DEB[q];d.t+=dt;d.vh-=90*dt;d.h+=d.vh*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.i=near(d.x,d.y,d.i);
    const gy=hxy(d.x,d.y,d.i)+(d.wheel?3:d.r),sp=Math.hypot(d.vx,d.vy);let on=0;
    if(d.h<gy){d.h=gy;if(d.vh<-8){d.vh=-d.vh*.38;d.vx*=.8;d.vy*=.8;if(!d.wheel){d.wx*=.6;d.wy*=.6;d.wz*=.6}}else{d.vh=0;on=1;const f=Math.exp(-(d.wheel?.3:2.2)*dt);d.vx*=f;d.vy*=f;if(!d.wheel){d.wx*=f;d.wy*=f;d.wz*=f}}}
    if(d.wheel){if(sp>6){d.g.rotation.y=-Math.atan2(d.vx,-d.vy)+d.cu*d.t*.3;d.tip=Math.max(0,d.tip-dt*2)}else d.tip=Math.min(1.5,d.tip+dt*3);d.g.rotation.z=d.sd*d.tip;d.inner.rotation.x+=sp*dt/3*(on?1:.3)}
    else{d.g.rotation.x+=d.wx*dt;d.g.rotation.y+=d.wy*dt;d.g.rotation.z+=d.wz*dt}
    d.g.position.set(d.x,d.h,d.y);if(d.t>45){scene.remove(d.g);DEB.splice(q,1)}}}
// lepas bagian: fb bumper depan, rb bumper belakang, sp spoiler, hl0/hl1 lampu depan, tl0/tl1 lampu belakang, lp lampu motor
// SOFTBODY: off = hanya ban lepas · low = + bumper & lampu lepas · med = + penyok dangkal · real = penyok dalam + spoiler lepas
const SBD={off:'Tidak ada kerusakan bodi. Hanya ban yang bisa tercopot.',low:'Bumper, spoiler, kap mesin, bagasi, pintu, fender, dan ban bisa copot (lebih sulit). Lampu jadi abu-abu & mati. Bodi tidak penyok.',med:'Bodi bisa penyok dangkal + bumper, spoiler, kap, bagasi, pintu, fender, dan ban bisa copot. Lampu jadi abu-abu & mati.',real:'Simulasi penuh: penyok dalam; kap, bagasi, pintu, fender, bumper, spoiler, dan ban bisa copot. Isi mesin terlihat. Lampu jadi abu-abu & mati.'};
function sbDent(m,lx,lz,dx,dz,sev){const M=opt.sb||'real';if(M==='off'||M==='low')return 0;if(M==='med')dent(m,lx,lz,dx,dz,Math.min(.45,sev*.35),2.2);else dent(m,lx,lz,dx,dz,sev);return 1}

const GREYM=new THREE.MeshPhongMaterial({color:0x4b4e54,shininess:10});
// lampu TIDAK copot: faces lampu di bodi diwarnai abu-abu (rusak/mati); lampu belakang (mesh sendiri) dipotong sisi itu & diganti kopi abu-abu
function grey(m,pr){const u=m.userData;for(const k of['bP','bA','bD']){const me=u[k];if(!me||!me.geometry.attributes.color)continue;const g=me.geometry,p=g.attributes.position.array,c=g.attributes.color.array,L=(p.length/9)|0;
  for(let t=0;t<L;t++){const i=t*9;if(pr((p[i]+p[i+3]+p[i+6])/3,(p[i+1]+p[i+4]+p[i+7])/3,(p[i+2]+p[i+5]+p[i+8])/3,(c[i]+c[i+3]+c[i+6])/3,(c[i+1]+c[i+4]+c[i+7])/3,(c[i+2]+c[i+5]+c[i+8])/3))for(let j=0;j<9;j++)c[i+j]=.3}g.attributes.color.needsUpdate=true}}
function greyT(m,u,pr){const me=u.bT;if(!me)return;const r=cutGeo(me.geometry,pr);if(!r[1])return;me.geometry.dispose();me.geometry=r[0];const q=new THREE.Mesh(r[1],GREYM);m.add(q);(u.greys=u.greys||[]).push(q)}
// kap (xh), bagasi (xt), fender (xf0/1), pintu (xd0/1) copot jadi puing. Kap/bagasi membuka ISI: mesin V6 hybrid, aki, knalpot, bagasi
function xPart(c,m,u,dm,I,p,all){if(I.f1||I.na)return;const s=p[2]==='1'?1:-1;
  if(p==='xh'){dm.xh=1;all(PRED.hd(I));bay(m,u,c,'f')}
  else if(p==='xt'){dm.xt=1;all(PRED.tk(I));bay(m,u,c,'r')}
  else if(p[1]==='f'){(dm.xf=dm.xf||[0,0])[s<0?0:1]=1;all(PRED.fd(I,s))}
  else if(p[1]==='d'){(dm.xd=dm.xd||[0,0])[s<0?0:1]=1;all(PRED.dr(I,s))}}
function bay(m,u,c,sd){const I=kinfo(u.kk);
  if(!u.bay){const M=(h,o)=>new THREE.MeshPhongMaterial(Object.assign({color:h,shininess:60},o||{})),B=(g,w,h,d,x,y,z,mt)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);q.position.set(x,y,z);g.add(q)},
    C=(g,r,l,x,y,z,mt,rx,rz)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,12),mt);q.position.set(x,y,z);q.rotation.set(rx||0,0,rz||0);g.add(q)},
    blk=M(0x30343a),al=M(0xb7bcc4,{shininess:120}),bat=M(0x15171c),red=M(0xd8261b),ch=M(0xd5d9df,{shininess:150}),rub=M(0x111216),fl=M(0x2a2f38),box=M(0x6b5a3c),
    zF=(I.zn+5.4+I.cf+1)/2,zR=(I.cb-1+I.zr-5.6)/2,rear=c.k===1||c.k===3,f=new THREE.Group(),r=new THREE.Group(),
    V6=(g,z)=>{[-1,1].forEach(q=>{B(g,1.7,1.3,6.2,q*1.35,3.1,z,blk);B(g,1.9,.35,6.4,q*1.55,3.9,z,al);for(let i=0;i<3;i++)C(g,.38,.5,q*1.45,4.2,z-2+i*2,rub)});B(g,1.8,.8,5,0,4.3,z,al);C(g,.9,1.4,0,3.6,z+3.8,al,Math.PI/2);B(g,3.2,.6,2,0,2.5,z+4.5,blk)},   // 2 bank x 3 silinder, plenum, turbo, MGU hybrid
    EX=(g,z0,z1)=>[-1,1].forEach(q=>C(g,.35,Math.abs(z1-z0),q*I.hw*.45,2.4,(z0+z1)/2,ch,Math.PI/2)),
    BAT=(g,x,z)=>{B(g,2.6,1.6,3,x,3.2,z,bat);B(g,.5,.4,.5,x-.7,4.2,z,red);B(g,.5,.4,.5,x+.7,4.2,z,ch)};
    B(f,I.hw*1.5,.3,Math.abs(I.cf-I.zn)-7,0,2.2,zF,fl);B(r,I.hw*1.5,.3,Math.abs(I.zr-I.cb)-7,0,2.2,zR,fl);
    if(!rear){V6(f,zF);BAT(f,I.hw*.55,zF-3.4);EX(f,zF-4,zF+3);B(f,I.hw*1.3,2.6,.5,0,3.3,I.zn+6.6,al);   // mesin depan, aki, knalpot, radiator
      B(r,4.8,1.4,3.6,-2.4,3.1,zR,box);B(r,4,1.2,3,2.6,3,zR+.8,box);C(r,2.2,.7,0,2.9,zR-2.2,rub,Math.PI/2);C(r,.6,.6,I.hw*.45,2.4,I.zr-6.5,ch,Math.PI/2);C(r,.6,.6,-I.hw*.45,2.4,I.zr-6.5,ch,Math.PI/2)}   // bagasi: koper, ban serep, ujung knalpot
    else{V6(r,zR);B(r,3,1.8,3.4,0,3,zR+5,blk);EX(r,zR-3,I.zr-6);BAT(r,-I.hw*.55,zR-2.6);B(r,I.hw*1.2,2.4,.5,-0,3.4,I.cb+1.5,al);   // mesin tengah/belakang + gearbox + knalpot + aki
      BAT(f,0,zF);B(f,I.hw*1.2,2,.5,0,3.2,I.zn+6.8,al);B(f,4.5,1.2,3,0,3,zF-2.5,box)}   // bagasi depan: aki/radiator/kotak
    B(f,I.hw*1.6,3.4,.4,0,3.5,I.cf+.3,rub);B(r,I.hw*1.6,3.4,.4,0,3.5,I.cb-.3,rub);   // sekat api depan & sekat bagasi belakang: isi kabin tersambung ke bay
    [-1,1].forEach(q=>{B(f,.4,2.6,Math.abs(I.cf-I.zn)-7,q*(I.hw-2.4),3,zF,rub);B(r,.4,2.6,Math.abs(I.zr-I.cb)-7,q*(I.hw-2.4),3,zR,rub)});   // dinding fender dalam
    f.visible=r.visible=false;m.add(f,r);u.bay={f,r}}
  (sd==='f'?u.bay.f:u.bay.r).visible=true}
function detach(c,p){const SB=opt.sb||'real';if(SB==='off')return;const m=meshOf(c);if(!m)return;const u=m.userData,dm=c.dm||(c.dm=dmNew()),bk=!!u.bk,parts=[];ownGeo(m);
  const cut=(key,pr,keep)=>{const me=u[key];if(!me)return;const r=cutGeo(me.geometry,pr);if(r[1]){me.geometry.dispose();me.geometry=r[0];if(!keep)parts.push([me,r[1]])}},
    all=pr=>{for(const k of['bP','bA','bD','dw'])cut(k,pr,k==='dw')},
    lamp=()=>{if(u.lamp&&u.lamp.visible){u.lamp.visible=false;u.hlx=1;dm.lp=1;parts.push([u.lamp,BHL.clone()])}};
  if(bk){
    if(p==='fb'){dm.fb=1;cut('bP',(x,y,z)=>z<-5.2&&y>3);cut('bA',(x,y,z)=>z<-5.2&&y>3);cut('bD',(x,y,z)=>z<-4&&y>6.5&&y<10);lamp()}
    else if(p==='sp'){dm.sp=1;cut('bA',(x,y,z)=>z>6&&y>8.4)}
    else if(p==='lp')lamp()}
  else{const I=kinfo(u.kk);
    if(p[0]==='x')xPart(c,m,u,dm,I,p,all)
    else if(p==='fb'){dm.fb=1;all(PRED.fb(I))}
    else if(p==='rb'){dm.rb=1;all(PRED.rb(I))}
    else if(p==='sp'){dm.sp=1;all(PRED.sp(I))}
    else if(p[0]==='h'){const s=p==='hl0'?-1:1;dm.hl[s<0?0:1]=1;grey(m,PRED.hl(I,s));cut('hlm',PRED.sd(s),1);if(dm.hl[0]&&dm.hl[1])u.hlx=1}
    else if(p[0]==='t'){const s=p==='tl0'?-1:1;dm.tl[s<0?0:1]=1;greyT(m,u,PRED.sd(s))}}
  dm.h=Math.min(1,dm.h+.06);spawnDebris(m,parts,c,1)}
function loseWheel(c,i){const m=meshOf(c);if(!m)return;const u=m.userData,dm=c.dm||(c.dm=dmNew());if(u.bk||dm.wl[i])return;
  dm.wl[i]=1;dm.lw++;dm.pull+=(i%2?1:-1)*(i<2?.9:.5);dm.h=Math.min(1,dm.h+.2);u.lw=u.lw||[0,0,0,0];u.lw[i]=1;ownGeo(m);
  if(u.dw){const r=cutGeo(u.dw.geometry,PRED.wh(WP(u.kk)[i]));if(r[1]){u.dw.geometry.dispose();u.dw.geometry=r[0]}}
  m.updateMatrixWorld(true);const wp=new THREE.Vector3();u.wh[i][0].getWorldPosition(wp);
  const v=c===pl||c.rt?[pl.vx,pl.vy]:cvel(c),sd=i%2?1:-1,o=rnd(8,16)*sd,g=new THREE.Group(),inner=new THREE.Mesh(u.G.W,MD);g.add(inner);g.rotation.y=m.rotation.y;g.position.copy(wp);scene.add(g);
  DEB.push({wheel:1,g,inner,x:wp.x,y:wp.z,h:wp.y,vx:v[0]*.9+Math.cos(c.a)*o,vy:v[1]*.9+Math.sin(c.a)*o,vh:rnd(10,20),t:0,i:ciOf(c),cu:rnd(-.5,.5),tip:0,sd});
  while(DEB.length>80){const d=DEB.shift();scene.remove(d.g)}
  if(c===pl){if(!dm.ask){dm.ask=1;wDlg()}return}
  if(dm.ask)return;dm.ask=1;if(c.k===3||Math.random()<.2){c.ret=1;c.rs=Math.random()<.5?-1:1;c.rtm=0}else{c.want=1;c.rp=1}}   // bot: F1 / 20% retired, 80% ke pit
function repairCar(c){const m=meshOf(c);c.dm=null;if(m)restoreCar(m)}
// tumbukan: penyok, lepasnya bumper/lampu/spoiler, dan peluang ban lepas (mobil 10%, F1 40%)
function crash(c,px,py,nx,ny,v){return;if(MP.on||st!=='race'||c.gone||c.pm||(c===pl&&pl.auto)||v<(c===pl?5:7))return;const now=performance.now();if(now-(c.dct||0)<300)return;c.dct=now;
  const XM=(opt.sb||'real')==='low'?1.5:(opt.sb==='med'?1.2:1),m=meshOf(c);if(!m)return;const u=m.userData,a=c.a,sa=Math.sin(a),ca=Math.cos(a),dx=px-c.x,dy=py-c.y,lx=dx*ca+dy*sa,lz=-(dx*sa-dy*ca),
    dirx=nx*ca+ny*sa,dirz=-(nx*sa-ny*ca),sev=Math.min(2.4,Math.max(.05,Math.pow((v-5)/30,1.15))),bk=!!u.bk,dm=c.dm||(c.dm=dmNew());
  if(!bk&&sbDent(m,lx,lz,dirx,dirz,sev))dm.h=Math.min(1,dm.h+sev*.16*(opt.sb==='med'?.35:1));
  const zi=lz<(bk?-3:-9)?0:lz>(bk?3:9)?1:lx<0?2:3,T=dm.th,z=dm.z,s=lx<0?0:1;z[zi]+=sev;
  if(zi===0){if(!dm.fb&&z[0]>T.fb)detach(c,'fb');if(!bk&&!dm.hl[s]&&z[0]>T.hl[s])detach(c,'hl'+s);if(!bk&&!dm.xh&&z[0]>(T.xh=T.xh||rnd(1.2,2.1))*XM)detach(c,'xh');if(!bk&&!(dm.xf&&dm.xf[s])&&z[0]>(T['xf'+s]=T['xf'+s]||rnd(1.3,2.3))*XM)detach(c,'xf'+s);if(bk&&!dm.lp&&z[0]>T.lp)detach(c,'lp')}
  else if(zi===1){if(!bk&&!dm.rb&&z[1]>T.rb)detach(c,'rb');if(!bk&&!dm.xt&&z[1]>(T.xt=T.xt||rnd(1.2,2.1))*XM)detach(c,'xt');if(!dm.sp&&z[1]>T.sp)detach(c,'sp');if(!bk&&!dm.tl[s]&&z[1]>T.tl[s])detach(c,'tl'+s)}
  else{if(!bk){const d=zi-2;if(!(dm.xd&&dm.xd[d])&&z[zi]>(T['xd'+d]=T['xd'+d]||rnd(1.2,2.2))*XM)detach(c,'xd'+d)}if(sev>.8&&!dm.sp&&Math.random()<.2)detach(c,'sp')}
  if(!bk&&v>16&&dm.lw<4&&Math.random()<(c.k===3?.4:.1)){const W=WP(u.kk);let bi=-1,bd=1e9;for(let i=0;i<4;i++)if(!dm.wl[i]){const d=Math.hypot(W[i][0]-lx,W[i][1]-lz);if(d<bd){bd=d;bi=i}}if(bi>=0)loseWheel(c,bi)}}
function hit(A,B,px,py,nx,ny,v,soft){if(MP.on||st!=='race'||v<4.5)return;const th=soft?13:8;if(A.k===2&&v>th)bikeCrash(A);if(B.k===2&&v>th)bikeCrash(B);crash(A,px,py,nx,ny,v);crash(B,px,py,-nx,-ny,v)}
function wallHit(c,v,nx,ny){try{fenceHit(c,v)}catch(_){}if(c.k===2){if(v>11)bikeCrash(c);return}crash(c,c.x-nx*7,c.y-ny*7,nx,ny,v)}
// ===== ragdoll pembalap (verlet 11 titik) =====
const ZGC=new THREE.CylinderGeometry(1,1,1,7),ZGH=new THREE.SphereGeometry(1.25,10,8),ZGW=new THREE.MeshPhongMaterial({color:0xf4f4f4,shininess:90}),ZGD=new THREE.MeshPhongMaterial({color:0x1b1b1f}),
  ZDL=[[0,1],[1,2],[1,3],[1,4],[3,5],[4,6],[2,7],[2,8],[7,9],[8,10],[0,2],[3,4],[7,8],[1,7],[1,8],[3,2],[4,2]],
  ZDB=[[1,2,.95,0],[1,3,.55,0],[3,5,.5,0],[1,4,.55,0],[4,6,.5,0],[2,7,.8,1],[7,9,.65,1],[2,8,.8,1],[8,10,.65,1]],ZGY=new THREE.Vector3(0,1,0),ZD3=new THREE.Vector3();
function rdNew(m,vx,vy,vh,j,gi){const u=m.userData;m.updateMatrixWorld(true);
  const L=[[0,11,-2.4],[0,9.4,-2.2],[0,6.4,.9],[-2,8.2,-3.6],[2,8.2,-3.6],[-1.7,7.3,-5.2],[1.7,7.3,-5.2],[-1.6,5.9,-1.4],[1.6,5.9,-1.4],[-1.5,3.7,.5],[1.5,3.7,.5]],
    suit=new THREE.MeshPhongMaterial({color:u.ac||0xe8532b,shininess:70}),
    P=L.map(q=>{const w=m.localToWorld(new THREE.Vector3(q[0],q[1],q[2])),k=.0167;return{x:w.x,y:w.y,z:w.z,px:w.x-(vx*j+rnd(-4,4))*k,py:w.y-(vh+rnd(-3,3))*k,pz:w.z-(vy*j+rnd(-4,4))*k}}),
    C=ZDL.map(e=>[e[0],e[1],Math.hypot(P[e[0]].x-P[e[1]].x,P[e[0]].y-P[e[1]].y,P[e[0]].z-P[e[1]].z)]),
    grp=new THREE.Group(),bones=ZDB.map(e=>{const me=new THREE.Mesh(ZGC,e[3]?ZGD:suit);grp.add(me);return me}),head=new THREE.Mesh(ZGH,ZGW);
  grp.add(head);scene.add(grp);const rd={P,C,grp,bones,head,acc:0,gi:gi||0,gy:[]};ZDS.push(rd);return rd}
function rdStep(rd,dt){rd.acc=Math.min(.1,rd.acc+dt);const P=rd.P;
  while(rd.acc>=1/60){rd.acc-=1/60;
    for(const p of P){const vx=(p.x-p.px)*.994,vy=(p.y-p.py)*.994,vz=(p.z-p.pz)*.994;p.px=p.x;p.py=p.y;p.pz=p.z;p.x+=vx;p.y+=vy-.025;p.z+=vz}
    rd.gi=near(P[2].x,P[2].z,rd.gi);const gy=P.map(p=>hxy(p.x,p.z,rd.gi)+.7);
    for(let it=0;it<5;it++){for(const e of rd.C){const A=P[e[0]],B=P[e[1]];let dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z;const d=Math.hypot(dx,dy,dz)||1e-4,f=(d-e[2])/d*.5;dx*=f;dy*=f;dz*=f;A.x+=dx;A.y+=dy;A.z+=dz;B.x-=dx;B.y-=dy;B.z-=dz}
      P.forEach((p,q)=>{if(p.y<gy[q]){const vy=p.y-p.py;p.y=gy[q];p.py=p.y+vy*.25;p.px=p.x-(p.x-p.px)*.6;p.pz=p.z-(p.z-p.pz)*.6}})}}
  ZDB.forEach((e,i)=>{const A=P[e[0]],B=P[e[1]],me=rd.bones[i];ZD3.set(B.x-A.x,B.y-A.y,B.z-A.z);const L=ZD3.length()||1e-3;me.position.set((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);me.quaternion.setFromUnitVectors(ZGY,ZD3.multiplyScalar(1/L));me.scale.set(e[2],L,e[2])});
  rd.head.position.set(P[0].x,P[0].y,P[0].z)}
function rdClear(rd){if(!rd)return;scene.remove(rd.grp);const i=ZDS.indexOf(rd);if(i>=0)ZDS.splice(i,1)}
function clearFx(){SBA.clear();for(const d of DEB)scene.remove(d.g);DEB.length=0;for(const r of ZDS.slice())rdClear(r)}
// ===== motor jatuh: terlempar kalau kencang, pembalap ragdoll, respawn 5 detik =====
function bikeCrash(c){if(MP.on||c.cr||c.gone||c.pm||(c===pl&&pl.auto)||st!=='race')return;const m=meshOf(c);if(!m||!m.userData.bk)return;
  const isP=c===pl,vv=isP?[pl.vx,pl.vy]:cvel(c),sp=Math.hypot(vv[0],vv[1]),fly=sp>60,dm=c.dm||(c.dm=dmNew());
  c.cr={t:0,h:0,vh:fly?rnd(9,15)+sp*.1:0,rx:m.rotation.x,rz:m.rotation.z,wx:fly?rnd(-8,8):0,wz:fly?(Math.random()<.5?-1:1)*rnd(4,9):0,sd:(m.rotation.z||0)>=0?1:-1,bn:0,hit:0};
  if(!dm.fb&&Math.random()<.6)detach(c,'fb');if(!dm.lp&&Math.random()<.6)detach(c,'lp');if(!dm.sp&&Math.random()<.5)detach(c,'sp');
  ownGeo(m);{const u=m.userData;for(const e of[['bA',ZDA],['bD',ZDD]]){const me=u[e[0]],r=cutGeo(me.geometry,e[1]);if(r[1]){me.geometry.dispose();me.geometry=r[0]}}}   // pembalap lepas dari motor
  c.cr.rd=rdNew(m,vv[0],vv[1],fly?rnd(12,22):rnd(2,7),fly?1.25:1.05,ciOf(c));
  if(isP){pl.w=(Math.random()-.5)*5;for(const q in ip)ip[q]=0;pl.th=pl.br=0;sh=Math.max(sh,.5)}else spin(c,ciOf(c),vv[0],vv[1],(Math.random()-.5)*6)}
function crashAnim(k,dt){
  if(k.h>0||k.vh>0){k.vh-=90*dt;k.h+=k.vh*dt;k.rx+=k.wx*dt;k.rz+=k.wz*dt;
    if(k.h<=0){k.h=0;if(k.vh<-9&&k.bn<3){k.vh=-k.vh*.38;k.bn++;k.wx*=.6;k.wz*=.6;k.hit=1}else k.vh=0}}
  else{const tz=k.sd*1.45;k.rz=tz+wr(k.rz-tz)*Math.exp(-4*dt);k.rx=wr(k.rx)*Math.exp(-5*dt)}}
function fxCar(c,m){const k=c.cr;if(k){m.rotation.x=k.rx;m.rotation.z=k.rz;m.position.y+=k.h+Math.abs(Math.sin(k.rz))*2.4}if((c.gh||0)>0&&((performance.now()/90)|0)&1)m.visible=false}
function plTrack(){const ni=near(pl.x,pl.y,pl.i);let d=ni-pl.i;if(d<-N/2)d+=N;if(d>N/2)d-=N;pl.pp+=d;pl.i=ni;
  const o2=(pl.x-X[ni])*NX[ni]+(pl.y-Y[ni])*NY[ni],LM=LMX(ni,o2,pl.auto),wf=pl.auto?[Math.abs(o2)-LM,Math.sign(o2)]:wallFit(pl,o2,ni,LM+6);
  if(wf[0]>0){const s2=wf[1];pl.x-=NX[ni]*s2*wf[0];pl.y-=NY[ni]*s2*wf[0];const nx=-s2*NX[ni],ny=-s2*NY[ni],vn=pl.vx*nx+pl.vy*ny;if(vn<0){pl.vx-=1.25*vn*nx;pl.vy-=1.25*vn*ny;pl.vx*=.9;pl.vy*=.9;pl.w*=.8}}
  return o2}
function aiTick(dt,o,v){for(const c of ai)if(!c.net)aiUpdate(c,dt,o,v);if(!MP.on&&String(opt.aicol)!=='0')for(let a=0;a<ai.length;a++)for(let b=a+1;b<ai.length;b++)aiPair(ai[a],ai[b])}
function plCrash(dt){const k=pl.cr;k.t+=dt;crashAnim(k,dt);if(k.hit){k.hit=0;pl.vx*=.7;pl.vy*=.7}
  const o=(pl.x-X[pl.i])*NX[pl.i]+(pl.y-Y[pl.i])*NY[pl.i],off=Math.abs(o)>TW/2+6,f=Math.exp(-(k.h>0?.12:off?2.6:1.15)*dt);
  pl.vx*=f;pl.vy*=f;pl.a+=pl.w*dt;pl.w*=Math.exp(-1.3*dt);pl.x+=pl.vx*dt;pl.y+=pl.vy*dt;pl.th=pl.br=0;pl.rpm=0;pl.ss=0;pl.ax=0;
  const o2=plTrack();rdStep(k.rd,dt);$('cd').textContent=k.t<5?'RESPAWN '+Math.ceil(5-k.t):'';
  aiTick(dt,o2,Math.hypot(pl.vx,pl.vy));if(k.t>=5)plRespawn()}
function plRespawn(){const k=pl.cr;rdClear(k.rd);pl.cr=null;restoreCar(pcar);pl.dm=null;
  const i0=near(pl.x,pl.y,pl.i),o0=(pl.x-X[i0])*NX[i0]+(pl.y-Y[i0])*NY[i0],o1=Math.max(-18,Math.min(18,o0));
  pl.x=X[i0]+NX[i0]*o1;pl.y=Y[i0]+NY[i0]*o1;pl.a=Math.atan2(TX[i0],-TY[i0]);pl.vx=pl.vy=0;pl.w=0;pl.g=0;pl.sht=0;pl.th=pl.br=0;pl.sk=0;pl.i=i0;pl.gh=3;pl.rs=1;ca=pl.a;$('cd').textContent=''}
function aiRespawn(c){const m=meshOf(c);rdClear(c.cr.rd);c.cr=null;if(m)restoreCar(m);c.dm=null;c.free=0;c.v=0;c.ov=0;c.yo=0;c.g=0;c.sht=0;c.hit=0;c.ms=0;c.gr=2.5;c.br=0;
  const o=Math.max(-18,Math.min(18,c.o));c.o=o;c.tl=o;c.tk=0;c.p=Math.floor(c.p);c.gh=3;apos(c)}
function bikeSlip(off,sf,dt){if(pl.k!==2||!off||pl.dnf||pl.cr||pl.auto||st!=='race'||MP.on)return false;const s=Math.hypot(pl.vx,pl.vy);
  if(s>26&&Math.random()<dt*(s-18)*.03*(sf[0]<.36?2.5:1)){bikeCrash(pl);return true}return false}
// ===== dialog ban lepas, spectator, HUD =====
function wDlg(){pl.wd=1;paused=1;for(const q in ip)ip[q]=0;const f1=pl.k===3;$('pWP').hidden=f1;
  $('pWt').textContent=f1?'F1 tidak bisa lanjut balapan tanpa ban. Pilih spectator atau retired.':'Bawa mobil ke pit sendiri (perbaikan 35 detik, sudah termasuk bodi), jadi spectator, atau retired.';
  $('pz').style.display='flex';showP('pW')}
function wdEnd(){pl.wd=0;paused=0;$('pz').style.display='none'}
function specCar(){const l=ai.filter(c=>!c.gone&&!c.ret&&!c.net&&sg(c));if(!l.length)return null;if(spI<0)return l.reduce((a,b)=>b.p>a.p?b:a);return l[((spI%l.length)+l.length)%l.length]}
function startSpec(){pl.spec=1;pl.dnf=1;pl.w=(Math.random()<.5?-1:1)*1.2;pl.th=0;closePit(1);spI=-1;$('spec').hidden=false;$('cd').textContent=''}
$('pz').addEventListener('click',e=>{const id=e.target.id;if(id==='pWP')wdEnd();else if(id==='pWS'){wdEnd();if(CAR.on)carDnf();else startSpec()}else if(id==='pWQ'){wdEnd();if(CAR.on)carDnf();else toMenu()}});
$('spB').onclick=()=>{spI=(spI<0?0:spI)-1};$('spF').onclick=()=>{spI=(spI<0?0:spI)+1};$('spQ').onclick=()=>toMenu();
function dmgHud(){if(pl.spec){const c=specCar();$('spL').textContent=c?'👁 Bot #'+(ai.indexOf(c)+1)+(spI<0?' (P1)':''):'👁 SPECTATOR'}
  const d=pl.dm;if(pl.cr||!d||(!d.h&&!d.lw))return'';const col=d.lw?'#e33':'#fa0';
  return'<div class="gl" style="color:'+col+'">BODY '+Math.round((1-d.h)*100)+'%'+(d.lw?' · BAN LEPAS ×'+d.lw+' (tembus)':'')+'</div><div class="bar"><i style="width:'+(1-d.h)*100+'%;background:'+col+'"></i></div>'+(d.lw&&!pl.dnf?'<div class="gl" style="color:#e33">'+(pl.k===3?'':'MASUK PIT')+'</div>':'')}
function update(dt){crewStep(dt);plLights(dt);
  ca+=wr((pl.spec&&specCar()||pl).a-ca)*Math.min(1,dt*6);if(sh>0)sh-=dt;
  if(st==='count'){cd-=dt;$('cd').textContent=cd>0?Math.ceil(cd):'';if(cd<=0){st='race';gt=.9;$('cd').textContent='GO!'}}
  if(gt>0){gt-=dt;if(gt<=0)$('cd').textContent=''}
  if(MP.on)mpStep(dt);
  carStep(dt);
  if(st==='menu'||st==='count')return;
  debStep(dt);sbStep(dt);
  const race=st==='race';if(race){pl.tot+=dt;pl.lt+=dt}GMX=GMs[pl.k];GT=GTs[pl.k];
  if(race)wxStep(dt);
  if(race&&!pl.dnf&&!pl.ret&&!pl.auto&&pl.tw>=.995)doDnf();
  if(pl.ret&&!pl.auto){retStep(dt);return}
  if(race&&!pl.dnf&&!pl.ret&&!pl.auto&&ip.V&&!pl.cr&&!pl.vp&&(pl.rs||0)<=0){   // RESET: mobil dikembalikan ke aspal, menghadap arah balap, kecepatan nol
    const i0=near(pl.x,pl.y,pl.i),o0=(pl.x-X[i0])*NX[i0]+(pl.y-Y[i0])*NY[i0],o1=Math.max(-18,Math.min(18,o0));
    pl.x=X[i0]+NX[i0]*o1;pl.y=Y[i0]+NY[i0]*o1;pl.a=Math.atan2(TX[i0],-TY[i0]);pl.vx=pl.vy=0;pl.w=0;pl.g=0;pl.sht=0;pl.th=pl.br=0;pl.sk=0;pl.i=i0;pl.rs=3;ca=pl.a}
  pl.vp=ip.V;if(pl.rs>0)pl.rs-=dt;if(pl.gh>0)pl.gh-=dt;if(pl.cr){plCrash(dt);return}
  const k=race&&!pl.dnf?ip:(pl.dnf?{L:0,R:0,G:0,B:0}:{L:0,R:0,G:0,B:1});
  {const dg=k.R-k.L,wl=(opt.steer==='wheel'||ip.pad)&&race&&!pl.dnf&&ip.A,t=Math.max(-1,Math.min(1,(wl?ip.A:dg)*opt.sens));pl.ss+=(t-pl.ss)*Math.min(1,dt*(wl?(ip.tl?9:12):t?4.5:8))}
  let a=pl.a,fx=Math.sin(a),fy=-Math.cos(a),rx=Math.cos(a),ry=Math.sin(a);
  let vf=pl.vx*fx+pl.vy*fy,vl=pl.vx*rx+pl.vy*ry;
  const o=(pl.x-X[pl.i])*NX[pl.i]+(pl.y-Y[pl.i])*NY[pl.i],sf=pitRd(pl.i,o)?[1,0]:surf(o,wxL()),off=sf[0]<.8,ld=lf(pl.i,Math.hypot(pl.vx,pl.vy));if(bikeSlip(off,sf,dt))return;
  // model sepeda: sudut slip ban, lingkaran gesek, transfer beban, downforce, ABS
  {const gT=k===ip&&ip.gsT?ip.GA||0:(k.G?1:0),bT=k===ip&&ip.bsT?ip.BA||0:(k.B?1:0);   // slide = pedal analog 0..1
  pl.th+=(gT-pl.th)*Math.min(1,dt*(gT>pl.th?(ip.gsT?7:3):10));pl.br+=(bT-pl.br)*Math.min(1,dt*(bT>pl.br?(ip.bsT?9:5):12))}
  const lwN=pl.dm?pl.dm.lw:0,lwP=pl.dm?pl.dm.pull:0,tgp=(pl.dnf?.15:tireGrip())*(1-.15*lwN)*(pl.air?.1:1),th=pl.th,br=pl.br,sg=vf<0?-1:1,h=dt/4;let w=pl.w,ax=0;
  // transmisi: 6 gigi, torsi tiap gigi, rev limiter, otomatis atau manual
  const sl0=(H[(pl.i+1)%N]-H[pl.i])/ds*(Math.sin(a)*TX[pl.i]-Math.cos(a)*TY[pl.i]);let TH=0;{const vfp=Math.max(0,vf),GM=GMX;
    if(pl.sht>0)pl.sht-=dt;
    if(opt.trans==='auto'){if(pl.sht<=0){if(vfp/GM[pl.g]>.955&&pl.g<GMX.length-1){pl.g++;pl.sht=SHU[pl.k]}else if(pl.g>0&&vfp<GM[pl.g-1]*.86){pl.g--;pl.sht=SHD[pl.k]}}}
    else{if(ip.U&&!pl.su&&pl.g<GMX.length-1){pl.g++;pl.sht=SHU[pl.k]}if(ip.D&&!pl.sd&&pl.g>0){pl.g--;pl.sht=SHD[pl.k]}}
    pl.su=ip.U;pl.sd=ip.D;
    const rp=vfp/GM[pl.g];pl.rpm=rp;
    TH=vf<0?60:rp<1?thr(pl.k,vfp,rp,pl.g,tgp)*(pl.sht>0?0:1):0}
  for(let s=0;s<4;s++){
    const av=Math.abs(vf),vfa=Math.max(av,9),sp=Math.min(1,av/14),de=pl.ss*.5/(1+(vf/80)**2);
    const Gt=(70+av*.3+(pl.dm&&pl.dm.fb?0:DF[pl.k]*PSU.df)*av*av)*PSU.gm*sf[0]*tgp*CGR[pl.k]*ld*(1+.5*Math.min(1,av/100)*(Math.abs(o)<BE?Math.abs(bkS(pl.i)):0)),lt=Math.max(-.1,Math.min(.1,-pl.ax*.0009)),ab=DF[pl.k]*22*Math.min(1,av/140),Gf=Gt*(.5+lt+PSU.gb-ab),Gr=Gt*(.5-lt-PSU.gb+ab);
    const kf=Math.sqrt(1-(.8*br)**2),kr=Math.sqrt(1-(.55*br)**2-(.55*th*Math.max(0,1-av/130))**2);
    const af=Math.atan((vl+10*w)/vfa)-de*sg,ar=Math.atan((vl-10*w)/vfa);pl.fa=Math.abs(af);pl.ra=Math.abs(ar);
    const Ff=Gf*kf*Math.tanh(-520*af/(Gf*kf))*sp*FO(af,Gf*kf),Fr=Gr*kr*Math.tanh(-520*ar/(Gr*kr))*sp*FO(ar,Gr*kr)*(1-(th>.7&&av<120?.06*(th-.7)/.3:0));
    ax=th*TH*(pl.fuel>0?1+.04*(1-pl.fuel/FUEL):.2)*(off?.92:1)-(1-th)*Math.min(1.2,pl.rpm)*8-Math.max(0,pl.rpm-1)*70-60*sl0-(pl.air?0:(vf>1?br*165:br*55))-DG[pl.k]*(pl.lp?1.12:1)*vf*av-.6*sg*Math.min(1,av)-sf[1]*vf;
    const dvf=(ax+vl*w)*h,dvl=(Ff*Math.cos(de)+Fr-vf*w)*h;
    w+=(10*Ff*Math.cos(de)-10*Fr)/90*h;w-=w*Math.max(0,1-av/20)*6*h;w=Math.max(-3,Math.min(3,w));if(lwN)w+=lwP*(.5+av*.012)*h;
    vf=Math.max(-30,vf+dvf);if(lwN){const cp=lwN>1?34:46;if(vf>cp)vf=cp}vl+=dvl;a+=w*h;
  }
  pl.w=w;pl.ax=ax;if(pl.k===2&&race&&!pl.dnf&&!pl.cr&&!pl.auto&&!MP.on&&Math.hypot(vf,vl)>35){if(pl.ra>.2&&th>.7&&Math.random()<dt*(pl.ra-.2)*9){bikeCrash(pl);return}if(pl.fa>.24&&br>.5&&Math.random()<dt*(pl.fa-.24)*9){bikeCrash(pl);return}}if(FLG.y&&race&&!pl.dnf&&inZone(pl.i)&&vf>50)vf-=(vf-50)*Math.min(1,dt*4);   // yellow flag: dipaksa melambat ke 120 km/j
  pl.a=a;fx=Math.sin(a);fy=-Math.cos(a);rx=Math.cos(a);ry=Math.sin(a);
  {const sp2=pl.auto?pl.rl.v:Math.hypot(vf,vl);if(race){pl.fuel=Math.max(0,pl.fuel-sp2*dt/TL*FUEL/FLAPS);pl.tw+=sp2*dt/TL/TR[pl.tire].l*wearK(pl.tire,WX.wt)}}
  {const bq=Math.abs(o)<BE+4?bkS(pl.i)*Math.min(1,Math.hypot(pl.vx,pl.vy)/22):0;if(bq){const gx=-G0B*bq*NX[pl.i]*dt,gy=-G0B*bq*NY[pl.i]*dt;vf+=gx*fx+gy*fy;vl+=gx*rx+gy*ry}}
  pl.vx=fx*vf+rx*vl;pl.vy=fy*vf+ry*vl;pl.x+=pl.vx*dt;pl.y+=pl.vy*dt;if(race&&!pl.dnf)pitStep(dt,o,vf);if(pl.ret&&pl.auto&&pl.rl&&pl.rl.pm===3){$('cd').textContent='RETIRED';retT+=dt;if(retT>2.5){toMenu();return}}
  const ni=near(pl.x,pl.y,pl.i);let d=ni-pl.i;if(d<-N/2)d+=N;if(d>N/2)d-=N;pl.pp+=d;pl.i=ni;
  const o2=(pl.x-X[ni])*NX[ni]+(pl.y-Y[ni])*NY[ni],LM=LMX(ni,o2,pl.auto),wf=pl.auto?[Math.abs(o2)-LM,Math.sign(o2)]:wallFit(pl,o2,ni,LM+6);
  if(wf[0]>0){const s2=wf[1];pl.x-=NX[ni]*s2*wf[0];pl.y-=NY[ni]*s2*wf[0];
    const nx=-s2*NX[ni],ny=-s2*NY[ni],vn=pl.vx*nx+pl.vy*ny;   // nx,ny menunjuk ke dalam trek: pantulan, bukan menempel
    if(vn<0){pl.vx-=1.25*vn*nx;pl.vy-=1.25*vn*ny;{const sc=1-Math.min(.25,.05-vn*.004);pl.vx*=sc;pl.vy*=sc}pl.w*=.8;sh=Math.min(.45,-vn*.02);if(vn<-8)wallHit(pl,-vn,nx,ny)}}
  // penyelamat: macet di luar aspal lebih dari 4 detik, mobil dikembalikan ke tengah trek
  pl.sk=race&&Math.hypot(pl.vx,pl.vy)<3&&Math.abs(o2)>TW/2+6?(pl.sk||0)+dt:0;
  if(pl.sk>4&&!pl.spec){pl.x=X[ni];pl.y=Y[ni];pl.a=Math.atan2(TX[ni],-TY[ni]);pl.vx=pl.vy=0;pl.w=0;pl.sk=0}
  const L1=Math.floor(pl.pp/N);
  if(race&&!pl.dnf&&L1>pl.lap){
    if(pl.lap>=0&&(!best||pl.lt<best)){best=pl.lt;try{localStorage.setItem(BK,best)}catch(_){}}
    if(CAR.on&&pl.lap>=0&&pl.lt>20&&(!CAR.pb||pl.lt<CAR.pb))CAR.pb=pl.lt;try{radLap(pl.lt,best)}catch(_){}pl.lt=0;pl.lap=L1;if(ENDU.on?pl.tot>=ENDU.T:L1>=LAPS)finish();
  }
  for(const c of ai)if(!c.net)aiUpdate(c,dt,o,vf);
  if(!MP.on&&String(opt.aicol)!=='0')for(let ia=0;ia<ai.length;ia++)for(let ib=ia+1;ib<ai.length;ib++){const A=ai[ia],B=ai[ib];if(!A.gone&&!B.gone&&Math.abs(A.x-B.x)<90&&Math.abs(A.y-B.y)<90)aiPair(A,B)}
  /* AI lama, diganti aiUpdate
  for(const c of ai){
    let vt=VT[Math.floor(((c.p%N)+N)%N)]*c.sk;
    for(const e of ai)if(e!==c){const q=(e.p-c.p)*ds;if(q>0&&q<46&&Math.abs(e.o-c.o)<14)vt=Math.min(vt,e.v)}
    const dp=(pl.pp-c.p)*ds;if(dp>0&&dp<46&&Math.abs(o-c.o)<14)vt=Math.min(vt,Math.max(vf,45));
    c.v+=Math.max(-220*dt,Math.min(75*dt,vt-c.v));c.p+=c.v*dt/ds;if(aiDone(c))c.fin=1;
    c.ov+=(c.lane-c.o)*6*dt;c.ov*=Math.exp(-2.2*dt);c.o=Math.max(-48,Math.min(48,c.o+c.ov*dt));
    apos(c);
    // tabrakan dua arah: 3 lingkaran per mobil, impuls elastis sebagian
    let bd=0,bx=0,by=0;
    for(const u of[-11,0,11])for(const z of[-11,0,11]){
      const ex=pl.x+Math.sin(pl.a)*u-c.x-Math.sin(c.a)*z,ey=pl.y-Math.cos(pl.a)*u-c.y+Math.cos(c.a)*z,ed=Math.hypot(ex,ey);
      if(ed<17&&17-ed>bd){bd=17-ed;bx=ex/(ed||1);by=ey/(ed||1)}}
    if(bd>0){
      const i=Math.floor(((c.p%N)+N)%N),avx=TX[i]*c.v+NX[i]*c.ov,avy=TY[i]*c.v+NY[i]*c.ov,vn=(pl.vx-avx)*bx+(pl.vy-avy)*by;
      if(vn<0){const j=-1.35*vn/2;pl.vx+=bx*j;pl.vy+=by*j;const nx=avx-bx*j,ny=avy-by*j;c.v=Math.max(0,nx*TX[i]+ny*TY[i]);c.ov=nx*NX[i]+ny*NY[i];sh=Math.min(.45,-vn*.012);pl.w+=(Math.random()-.5)*.4*Math.min(1,-vn/30)}
      pl.x+=bx*bd*.5;pl.y+=by*bd*.5;c.o-=(bx*NX[i]+by*NY[i])*bd*.5;c.p-=(bx*TX[i]+by*TY[i])*bd*.5/ds;
    }
  }*/
}
/* kode 2D lama, tidak dipakai lagi
function car(px,py,an,col,pc){
  x.save();x.translate(px,py);x.rotate(an);
  x.fillStyle='rgba(0,0,0,.28)';x.fillRect(-8,-15,18,34);
  x.fillStyle='#111';[[-9,-11],[5.5,-11],[-9,8],[5.5,8]].forEach(w=>x.fillRect(w[0],w[1],3.5,8));
  x.fillStyle=col;x.fillRect(-7,-16,14,32);
  x.fillStyle=pc;x.fillRect(-1.6,-16,3.2,32);
  x.fillStyle='#10151a';x.fillRect(-5,-6,10,8);x.fillRect(-8,13,16,3);
  x.restore();
}
function draw(){
  x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='#2f6e2a';x.fillRect(0,0,W,H);
  x.save();x.translate(W/2+(Math.random()-.5)*sh*30,H*.68+(Math.random()-.5)*sh*30);x.scale(S,S);x.rotate(-ca);x.translate(-pl.x,-pl.y);
  const R=Math.hypot(W,H)/S,g=100;
  for(let gx=Math.floor((pl.x-R)/g)*g;gx<pl.x+R;gx+=g)for(let gy=Math.floor((pl.y-R)/g)*g;gy<pl.y+R;gy+=g){
    const h=Math.sin(gx*12.9+gy*78.2)*43758,f=h-Math.floor(h);x.fillStyle=f>.5?'#2a6226':'#37802f';x.fillRect(gx+f*60,gy+(1-f)*60,28,28)}
  x.lineJoin='round';
  x.strokeStyle='#e4e4e4';x.lineWidth=TW+84;x.stroke(TP);
  x.strokeStyle='#cdbb8c';x.lineWidth=TW+72;x.stroke(TP);
  x.strokeStyle='#c8322d';x.lineWidth=TW+18;x.stroke(TP);
  x.strokeStyle='#fff';x.setLineDash([14,14]);x.stroke(TP);x.setLineDash([]);
  x.strokeStyle='#3b3e44';x.lineWidth=TW;x.stroke(TP);
  x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.5;x.setLineDash([18,22]);x.stroke(TP);x.setLineDash([]);
  x.save();x.translate(X[0],Y[0]);x.rotate(AN[0]);x.fillStyle='#fff';x.fillRect(-4,-TW/2,8,TW);x.fillStyle='#111';for(let k=0;k<7;k++)x.fillRect(k%2?0:-4,-TW/2+k*8,4,8);x.restore();
  for(const c of ai)car(c.x,c.y,c.a,c.col,'#fff');
  car(pl.x,pl.y,pl.a,'#d5dade','#00d2be');
  x.restore();*/
// kamera di dalam badan mobil lain? sembunyikan mobil itu agar tidak tembus (kamera utama & kaca spion)
function camInside(m,p){const dx=p.x-m.position.x,dz=p.z-m.position.z,c=Math.cos(m.rotation.y),n=Math.sin(m.rotation.y),lx=dx*c-dz*n,lz=dx*n+dz*c,dy=p.y-m.position.y;return Math.abs(lx)<12.5&&Math.abs(lz)<26&&dy<10&&dy>-2}
function hq(px,py,i){const f=((px-X[i])*TX[i]+(py-Y[i])*TY[i])/ds;return hxy(px,py,((i+Math.floor(f))%N+N)%N)}
// ===== fisika vertikal: gravitasi, suspensi pegas-peredam, udara/lompatan, pendaratan keras merusak bodi =====
const GV=72;   // gravitasi (satuan game per detik kuadrat)
// ===== SETUP SUSPENSI: pegas depan/belakang + ride height (pemain dan AI) =====
function suGet(){const o=opt.su||{};return{fs:o.fs!==undefined?o.fs:.5,rs:o.rs!==undefined?o.rs:.5,rh:o.rh!==undefined?o.rh:.5}}
function suFx(S){const bal=S.fs-S.rs,stiff=(S.fs+S.rs)/2-.5;   // pegas depan lebih keras = understeer, belakang lebih keras = oversteer
  return{gb:-.085*bal,gm:1-.07*Math.abs(bal)-.04*Math.max(0,stiff)+.02*(1-Math.abs(stiff*2)),df:1+.5*(.5-S.rh),rl:1.35-((S.fs+S.rs)/2)*.7}}
function aiSu(){const r=()=>Math.max(.12,Math.min(.88,.5+(Math.random()+Math.random()+Math.random()-1.5)*.5));return{fs:r(),rs:r(),rh:.35+Math.random()*.3}}
function aiFx(c){const f=suFx(c.su);c.gb=f.gb;c.gm=f.gm;c.dfm=f.df;c.rlv=f.rl}
let PSU={gb:0,gm:1,df:1,rl:1};   // diisi dari opt.su saat begin()/UI setup (opt belum ada saat file dimuat)
function pose(m,x,y,a,i,k,c){
  const u=m.userData,dt=Math.min(.033,Math.max(.004,FD||.016)),fx=Math.sin(a),fy=-Math.cos(a),rx=Math.cos(a),ry=Math.sin(a),L=k===2?7:12,Wd=k===2?1.5:7,
    hC=hq(x,y,i),hF=hq(x+fx*L,y+fy*L,i),hB=hq(x-fx*L,y-fy*L,i),hR=hq(x+rx*Wd,y+ry*Wd,i),hL=hq(x-rx*Wd,y-ry*Wd,i),
    jump=u.lx==null?0:Math.hypot(x-u.lx,y-u.ly),hs=jump/dt,tn=performance.now();u.lx=x;u.ly=y;if(c){u.lm=c.lm||0;u.fo=c.fOn?1:0}
  let g=Math.max(hC,(hF+hB+hR+hL)/4,Math.max(hF,hB,hR,hL)-1.2)+.4+((u.lf||0)+(u.lr||0))/2;
  {const of=(x-X[i])*NX[i]+(y-Y[i])*NY[i],ro=Math.abs(of)>TW/2?Math.min(1,hs/60)*.5:0;if(ro)g+=ro*(Math.sin(tn*.071+x*.9)+Math.sin(tn*.113+y*.7))*.22}   // rumput/kerikil: ban memantul
  const dfx=(c&&c.dm&&c.dm.fb)?0:Math.min(300,40+DF[k]*hs*hs*4);g-=Math.min(.35,dfx*.004);   // downforce: tambahan gravitasi ~ v^2 (hilang jika bumper depan lepas)
  let imp=0;
  if(u.zy==null||jump>25||!isFinite(u.zy)){u.zy=g;u.zv=0;u.pg=g;u.gv=0;u.zo=0}
  else{u.gv+=((g-u.pg)/dt-u.gv)*.6;u.pg=g;let o=u.zy-g,v=u.zv;const gv=u.gv,n=3,h=dt/n;
    for(let q=0;q<n;q++){const po=o,ac=o>0?Math.max(-GV-dfx,-300*o-20*(v-gv)):-300*o-20*(v-gv);v+=ac*h;o+=(v-gv)*h;
      if(po>.05&&o<=0)imp=Math.max(imp,-(v-gv));   // saat mendarat: kecepatan benturan
      if(o<-2.4){o=-2.4;if(v<gv)v=gv}}
    if(o>80){o=80;v=Math.min(v,gv)}
    u.zy=g+o;u.zv=v;u.zo=Math.max(0,o)}
  const air=u.zo>.7;let tx=m.rotation.x+Math.atan2(hF-hB,2*L)+Math.atan2((u.lf||0)-(u.lr||0),24),tz=m.rotation.z+Math.atan2(hR-hL,2*Wd);
  if(!air&&k!==2){const px=u.sx,py=u.sy,pt=u.st;u.sx=x;u.sy=y;u.st=tn;
    if(px!=null&&tn-pt<120&&jump<25){const dd=Math.max(.004,(tn-pt)/1000),vx=(x-px)/dd,vy=(y-py)/dd;
      if(u.svx!=null){const aw=(vx-u.svx)/dd,ay=(vy-u.svy)/dd,al=aw*fx+ay*fy,at=aw*rx+ay*ry,f=Math.min(1,dd*7);u.sal=(u.sal||0)+(al-(u.sal||0))*f;u.sat=(u.sat||0)+(at-(u.sat||0))*f}
      u.svx=vx;u.svy=vy}else{u.svx=null;u.sal=u.sat=0}
    const sc=(k===3?.5:k===1?.9:1)*((c===pl||!c)?PSU.rl:(c.rlv||1));tx+=Math.max(-.05,Math.min(.05,(u.sal||0)*1.4e-4*sc));tz-=Math.max(-.07,Math.min(.07,(u.sat||0)*1.5e-4*sc))}   // suspensi: hidung turun saat rem, naik saat gas, bodi miring saat belok
  u.at=air?(u.at||0)+dt:0;
  if(air){const gas=(c===pl||!c)?pl.th>.15:!(c.dm&&c.dm.fb),tr=Math.max(-.5,Math.min(.5,Math.atan2(u.zv,Math.max(hs,20))))*.9;
    tx=gas?tr*.35:Math.max(-.7,tr-.25-u.at*.5);tz=0}   // di udara: gas = stabil, lepas gas (atau AI tanpa bumper depan) = hidung jatuh   // di udara hidung mengikuti lintasan
  if(u.rx==null||jump>25){u.rx=tx;u.rxv=0;u.rz=tz;u.rzv=0}
  else{const K=air?16:k===2?400:150,C=air?3:k===2?30:15;u.rxv+=(K*(tx-u.rx)-C*u.rxv)*dt;u.rx+=u.rxv*dt;u.rzv+=(K*(tz-u.rz)-C*u.rzv)*dt;u.rz+=u.rzv*dt;
    u.rx=Math.max(-.9,Math.min(.9,u.rx));u.rz=Math.max(-1.4,Math.min(1.4,u.rz))}
  const dm=c&&c.dm;m.rotation.order='YXZ';m.rotation.x=u.rx;m.rotation.z=u.rz+(dm?(dm.pull||0)*.03:0);
  u.lsh=(u.lsh||0)*Math.exp(-5*dt);m.position.y=u.zy+((u.shk||0)+u.lsh)*Math.sin(tn*.06)-(dm?dm.h*.7:0);
  if(imp>40&&c&&st==='race'&&!MP.on&&!RPL.on&&!c.gone&&!(c===pl&&pl.auto)){const sv=Math.min(1.4,(imp-40)/65);   // pendaratan keras: bodi penyok
    if(!u.bk){const lz=m.rotation.x<0?-13:13;if(sbDent(m,0,lz,0,lz<0?1:-1,sv*.8)){const d2=c.dm||(c.dm=dmNew());d2.h=Math.min(1,d2.h+sv*.1)}}
    if(c===pl)sh=Math.max(sh,Math.min(.5,imp*.007));u.lsh=Math.min(1.5,(u.lsh||0)+sv*.6)}}
// ===== MODE FOTO: kamera orbit mobil / drone bebas, game di-pause =====
const SPX={c:null,x:null,v:0,k:0};
function spdFx(){if(!SPX.c){SPX.c=$('spf');SPX.x=SPX.c.getContext('2d')}const c=SPX.c,live=(st==='race'||st==='count')&&!paused&&!PHO.on&&!RPL.on&&!pl.spec,kmh=live?Math.hypot(pl.vx,pl.vy)*2.4:0;
  SPX.v+=(kmh-SPX.v)*.12;const k=Math.max(0,Math.min(1,(SPX.v-130)/190));SPX.k=k;
  if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
  const g=SPX.x,w=c.width,h=c.height;g.clearRect(0,0,w,h);if(k<.02)return;
  const rg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.34,w/2,h/2,Math.max(w,h)*.75);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(0,0,0,'+(.45*k).toFixed(3)+')');g.fillStyle=rg;g.fillRect(0,0,w,h);   // vignette: tepi layar menggelap
  const n=Math.round(10+48*k),cx=w/2,cy=h*.46;g.lineCap='round';
  for(let i=0;i<n;i++){const a=Math.random()*6.283,r0=Math.min(w,h)*(.26+Math.random()*.26),len=(.07+Math.random()*.2)*Math.max(w,h)*(.4+k),r1=r0+len;   // garis kecepatan memancar dari tengah
    g.strokeStyle='rgba(255,255,255,'+((.05+Math.random()*.2)*k).toFixed(3)+')';g.lineWidth=1+Math.random()*2.4*k;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0*.8);g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1*.8);g.stroke()}}
// ===== bayangan & cahaya lampu menempel ke permukaan jalan (ikut tanjakan/turunan) =====
function gh(px,py,i0){let b=i0,bd=1e18;for(let k=-4;k<=4;k++){const j=(i0+k+N)%N,d=(X[j]-px)*(X[j]-px)+(Y[j]-py)*(Y[j]-py);if(d<bd){bd=d;b=j}}return hxy(px,py,b)}
function decalFit(){const list=[pcar].concat(acars);
  for(let n=0;n<list.length;n++){const m=list[n];if(!m||!m.visible)continue;const u=m.userData;if(!u)continue;const dx=m.position.x-cam.position.x,dz=m.position.z-cam.position.z,d2=dx*dx+dz*dz;if(d2>(n?3e5:6e6))continue;
    const c=n?ai[n-1]:pl;if(!c)continue;const i0=n?(((Math.floor(c.p)%N)+N)%N):pl.i;if(!isFinite(i0))continue;
    const th=m.rotation.y,cs=Math.cos(th),sn=Math.sin(th),gx=m.position.x,gz=m.position.z,gy=m.position.y,g1=(lx,lz)=>gh(gx+lx*cs+lz*sn,gz-lx*sn+lz*cs,i0);
    if(u.sd){if(!u.sdw){const sd=u.sd,p=sd.parent;if(p){p.remove(sd);const w=new THREE.Group();w.add(sd);p.add(w);u.sdw=w;sd.position.y=.2}}
      if(u.sdw&&d2<9e4){const gc=g1(0,0),sf=(g1(0,-14)-g1(0,14))/28,sr=(g1(7,0)-g1(-7,0))/14;u.sdw.position.y=gc-gy;u.sdw.rotation.x=Math.atan(sf);u.sdw.rotation.z=Math.atan(sr)}}
    const pool=u.lt&&u.lt[1];
    if(pool&&pool.visible&&d2<(n?2.5e5:6e6)){let pg=u.pg;if(!pg){pg=u.pg=new THREE.PlaneGeometry(58,250,1,12);pg.rotateX(-Math.PI/2);pg.translate(0,0,-146);pool.geometry=pg;pool.position.y=0}
      const ps=pg.attributes.position,a=-th,fx=Math.sin(a),fz=-Math.cos(a),dr=(fx*TX[i0]+fz*TY[i0])>=0?1:-1,sz_=pool.scale.z,pz=pool.position.z;
      for(let r=0;r<=12;r++){const lz=ps.getZ(r*2)*sz_+pz,wx=gx+lz*sn,wz=gz+lz*cs,idx=((i0+Math.round(-lz*dr/ds))%N+N)%N,y=(gh(wx,wz,idx)-gy)+.5;ps.setY(r*2,y);ps.setY(r*2+1,y)}ps.needsUpdate=true}}}
const PHO={on:0,idx:0,drone:0,cine:0,hide:0,oy:0,op:.22,od:46,sy:0,sp:.22,sd:46,dp:new THREE.Vector3(),dy:0,dpt:0,sdy:0,sdpt:0,fov:50,sfov:50,ds:70,jx:0,jy:0,kx:0,kz:0,ud:0,boost:0,vel:new THREE.Vector3(),t0:0,snap:0,sx:0,sz:0};
function phCars(){const r=[0];ai.forEach((c,i)=>{if(!c.gone&&!c.ret&&c.x<1e6)r.push(i+1)});return r}
function phCarO(){return PHO.idx&&ai[PHO.idx-1]?ai[PHO.idx-1]:pl}
function phMesh(){return PHO.idx&&acars[PHO.idx-1]?acars[PHO.idx-1]:pcar}
function phRF(){return PHO.drone?{x:cam.position.x,y:cam.position.z}:{x:phCarO().x,y:phCarO().y}}
function phReset(){const c=phCarO();PHO.oy=PHO.sy=c.a||0;PHO.op=PHO.sp=.22;PHO.od=PHO.sd=46;PHO.fov=PHO.sfov=50}
function phCam(){const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-PHO.t0)/1000||0));PHO.t0=now;const k=PHO.cine?1-Math.exp(-dt*3):1;
 if(PHO.drone){const cy=Math.cos(PHO.dy),sy=Math.sin(PHO.dy),cp=Math.cos(PHO.dpt),sp=Math.sin(PHO.dpt),mx=Math.max(-1,Math.min(1,PHO.jx+PHO.kx)),mz=Math.max(-1,Math.min(1,PHO.jy+PHO.kz)),s=PHO.ds*(PHO.boost?3:1);
  const tv=new THREE.Vector3((sy*cp*mz+cy*mx)*s,sp*mz*s+PHO.ud*s*.7,(-cy*cp*mz+sy*mx)*s);PHO.vel.lerp(tv,PHO.cine?1-Math.exp(-dt*3):1);PHO.dp.addScaledVector(PHO.vel,dt);if(PHO.dp.y<-5)PHO.dp.y=-5;
  PHO.sdy+=(PHO.dy-PHO.sdy)*k;PHO.sdpt+=(PHO.dpt-PHO.sdpt)*k;PHO.sfov+=(PHO.fov-PHO.sfov)*k;
  cam.position.copy(PHO.dp);cam.rotation.set(PHO.sdpt,-PHO.sdy,0,'YXZ');cam.fov=PHO.sfov;cam.updateProjectionMatrix()}
 else{const m=phMesh(),tx=m.position.x,ty=m.position.y+2.4,tz=m.position.z;PHO.sy+=(PHO.oy-PHO.sy)*k;PHO.sp+=(PHO.op-PHO.sp)*k;PHO.sd+=(PHO.od-PHO.sd)*k;PHO.sfov+=(PHO.fov-PHO.sfov)*k;const cp=Math.cos(PHO.sp);
  cam.position.set(tx-Math.sin(PHO.sy)*PHO.sd*cp,ty+Math.sin(PHO.sp)*PHO.sd+1.5,tz+Math.cos(PHO.sy)*PHO.sd*cp);cam.lookAt(tx,ty,tz);cam.fov=PHO.sfov;cam.updateProjectionMatrix()}}
function phSnapPlaceholder(){}
function phSnap(){try{$('c').toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='PolyRace-'+Date.now()+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},600)},'image/png')}catch(_){}}
function draw(){
  {const f=RPL.on&&RPL.pl?ai[RPL.pl-1]:pl;RF.x=f.x;RF.y=f.y;if(PHO.on){const r=phRF();RF.x=r.x;RF.y=r.y}}
  const SC=pl.spec?specCar():null,fp=SC||pl,fi=SC?ciOf(SC):pl.i,q=Math.hypot(pl.vx,pl.vy),s1=Math.sin(ca),c1=Math.cos(ca),hP0=hxy(fp.x,fp.y,fi),sl=(H[(pl.i+1)%N]-H[pl.i])/ds*(Math.sin(pl.a)*TX[pl.i]-Math.cos(pl.a)*TY[pl.i]);
  let hP=hP0;pcar.position.set(pl.x,.4+hP0,pl.y);pcar.rotation.y=-pl.a;anim(pcar,pl.vx*Math.sin(pl.a)-pl.vy*Math.cos(pl.a),pl.ss*.5/(1+(q/80)**2),pl.br,pl.ax*.0006,Math.max(-.35,Math.min(.35,pl.w*q*.0004)));pose(pcar,pl.x,pl.y,pl.a,pl.i,pl.k,pl);pl.air=(pcar.userData.zo||0)>.9;if(!SC)hP=hP0+(pcar.userData.zo||0)*.7;pitL(pcar,pl.auto);tireVis(pcar,pl.tire);pcar.visible=true;fxCar(pl,pcar);
  acars.forEach((m,i)=>{m.visible=i<ai.length});ai.forEach((c,i)=>{const m=acars[i];if(!(m.visible=(c.x-RF.x)**2+(c.y-RF.y)**2<2.4e6)){c.air=0;return}const ci=c.free?c.ni:Math.floor(((c.p%N)+N)%N);m.position.set(c.x,.4+hxy(c.x,c.y,ci),c.y);m.rotation.y=-c.a;anim(m,c.free?c.vx*Math.sin(c.a)-c.vy*Math.cos(c.a):c.v,c.free?0:Math.max(-.45,Math.min(.45,21*(HDL[ci]/(20*ds))+c.ov/Math.max(c.v,20))),c.br||0,-.06*(c.br||0),(c.free?0:(c.ro||0)),(c.x-RF.x)**2+(c.y-RF.y)**2<2e5);pose(m,c.x,c.y,c.a,ci,c.k,c);c.air=(m.userData.zo||0)>.9;pitL(m,c.pm>0);tireVis(m,c.tire);fxCar(c,m)});
  const cm=st==='menu'||SC||PHO.on?0:(+opt.cam||0);document.body.classList.toggle('cpk',cm===4&&!RPL.on);cam.fov=(cm===4?92:cm?74:62)+q*.1+(PHO.on?0:SPX.k*9);cam.near=cm?1:4;if(st==='menu'&&W>=600)cam.setViewOffset(W,SH,-Math.min(!$('carS').hidden?.52*W:.94*W,!$('carS').hidden?430:380)/2,0,W,SH);else if(cam.view)cam.clearViewOffset();cam.updateProjectionMatrix();
  if(PHO.on)phCam();else if(RPL.on)rpCam();else if(pitCin()){}else if(st==='menu'){const t=performance.now()/2500;cam.position.set(pl.x+Math.sin(t)*(RR=$('carS').hidden?58:50),20+hP,pl.y+Math.cos(t)*RR);cam.lookAt(pl.x,5+hP,pl.y)}
  else if(cm===4&&pcar.userData.eye){pcar.updateMatrixWorld(true);const e=pcar.userData.eye,v=pcar.localToWorld(e.clone()),t=pcar.localToWorld(new THREE.Vector3(e.x,e.y-.6,e.z-40));
    v.x+=(Math.random()-.5)*sh*2;v.y+=(Math.random()-.5)*sh*2;cam.position.copy(v);cam.lookAt(t)}
  else if(cm){pcar.updateMatrixWorld(true);const o=(pcar.userData.bk?CAMB:CAMP)[cm],v=pcar.localToWorld(new THREE.Vector3(o[0],o[1],o[2])),t=pcar.localToWorld(new THREE.Vector3(o[0],o[1]-.9,o[2]-40));
    v.x+=(Math.random()-.5)*sh*2;v.y+=(Math.random()-.5)*sh*2;cam.position.copy(v);cam.lookAt(t)}
  else{cam.position.set(fp.x-s1*37,13.5+hP,fp.y+c1*37);cam.lookAt(fp.x+s1*55,6.5+hP,fp.y-c1*55)}
  {const ii=pcar.userData.int;if(ii){const cp4=cm===4&&st!=='menu'&&!RPL.on&&!SC,u0=pcar.userData;ii.visible=true;   // interior selalu ada (terlihat lewat kaca)
    if(u0.bG){const gm=cp4?GLC:GLM;if(u0.bG.material!==gm)u0.bG.material=gm}
    if(cp4&&u0.wh)for(let i=0;i<2;i++)if(u0.wh[i])u0.wh[i][0].visible=false;   // roda depan tidak tampil di kokpit
    if(u0.clipM){const pls=u0.cps||[u0.cp],lcs=u0.cls||[u0.cl];if(cp4!==!!u0.ck){u0.ck=cp4;u0.clipM.forEach(m=>{m.clippingPlanes=cp4?pls:null;m.needsUpdate=true})}if(cp4){pcar.updateMatrixWorld(true);pls.forEach((p,i)=>p.copy(lcs[i]).applyMatrix4(pcar.matrixWorld))}}
    {const u=ii.userData;u.sp.rotation.z=-pl.ss*.5/(1+(q/80)**2)*3.2;const nw=performance.now();
      if(u.cx&&cm===4&&nw-u.sct>100){u.sct=nw;scrDraw(u.cx,256,128,u.sty,{spd:(typeof SPK==='function'?SPK(q):Math.round(q*2.4)),gear:pl.vx*Math.sin(pl.a)-pl.vy*Math.cos(pl.a)<-.5?'R':pl.g+1,rpm:Math.min(1,pl.rpm),lap:fmt(pl.lt)});u.tx.needsUpdate=true}}}}
  STR.position.copy(cam.position);for(const m of acars)if(m.visible&&camInside(m,cam.position))m.visible=false;try{decalFit()}catch(_){}if(GFX){GFX.pre();showroom();GFX.render()}else{showroom();renderer.render(scene,cam)}if(PHO.snap){PHO.snap=0;phSnap()}try{spdFx()}catch(_){}if(pl.spec){const mx=mr.getContext('2d');mx.setTransform(1,0,0,1,0,0);mx.clearRect(0,0,mr.width,mr.height)}else if(!PHO.on&&!RPL.on)mirrors(hP);hud();try{prox()}catch(_){}
}
function hud(){
  rank=st==='done'?res:1+ai.filter(c=>c.p>pl.pp&&sg(c)).length;
  $('top').innerHTML=(CAR.on&&CAR.ses!=='r'?'<b style="font-size:16px">'+(CAR.ses==='q'?'QUALIFYING':'PRACTICE')+'</b>':'<b style="font-size:18px">P'+rank+'</b> / '+(ai.filter(sg).length+1))+(opt.cls==='wec'?' <small>'+(pl.lp?'LMP':pl.k===1?'HYPERCAR':'GT3')+'</small>':'')+'<br>Lap '+(ENDU.on?Math.max(0,pl.lap)+1+'<br>⏱ '+(pl.tot>=ENDU.T?'🏁 selesaikan lap':fmtT(ENDU.T-pl.tot)):Math.min(LAPS,Math.max(0,pl.lap)+1)+' / '+(LAPS>999?'-':LAPS))+(CAR.on?carHud():'')+'<br>'+fmt(pl.lt)+(best?'<br>Best '+fmt(best):'')+'<br>'+clk()+'<br>'+wxHud();
  $('spd').innerHTML='<b>'+(typeof SPK==='function'?SPK(Math.hypot(pl.vx,pl.vy)):Math.round(Math.hypot(pl.vx,pl.vy)*2.4))+'</b><small>km/h</small><div class="gl">GEAR '+(opt.trans==='man'?'M':'A')+'</div><div class="gr">'+(pl.vx*Math.sin(pl.a)-pl.vy*Math.cos(pl.a)<-.5?'R':pl.g+1)+'</div>'+'<div style="height:4px;margin-top:3px;border-radius:2px;background:var(--acc);width:'+Math.min(100,pl.rpm*100)+'%"></div>'+
    (()=>{const T=TR[pl.tire],tw=Math.max(0,1-pl.tw),fl=pl.fuel;return'<div class="gl" style="color:'+(tw<.15?'#e33':T.c)+'">BAN '+T.s+' '+Math.round(tw*100)+'%</div><div class="bar"><i style="width:'+tw*100+'%;background:'+T.c+'"></i></div><div class="gl"'+(fl<1.5?' style="color:#e33"':'')+'>BBM '+fl.toFixed(1)+'L</div><div class="bar"><i style="width:'+fl/FUEL*100+'%"></i></div>'+(pl.auto?'<div class="gl" style="color:#fa0">PIT AUTO</div>':'')})()+dmgHud();
  mc.clearRect(0,0,170,96);mc.drawImage(mb,0,0);
  for(const c of ai){const q=mp(c.x,c.y);mc.fillStyle=c.col;mc.fillRect(q[0]-2,q[1]-2,4,4)}
  const q=mp(pl.x,pl.y);mc.fillStyle='#00c4b0';mc.beginPath();mc.arc(q[0],q[1],4,0,7);mc.fill();
}
// ===== menu utama POLY RACE =====
let GMX=[30,50,70,90,108,126],GT=[85,62,46,36,29,24];const GMs=[GMX.map(v=>v*116.667/126),GMX.map(v=>v*141.667/126),GMX.map(v=>v*1.05),[30,45,60,76,92,108,126,145],GMX.map(v=>v*133/126)],GTs=[GT,GT.map(v=>v*1.3),GT.map(v=>v*1.12),[90,70,56,46,38,32,27,23].map(v=>v*1.45),GT.map(v=>v*1.1)];
// Akselerasi & pindah gigi seperti v9; top speed GT3 280 km/h, Hypercar 340 km/h (1 unit = 2.4 km/h). = min(batas traksi, daya/kecepatan), jadi akselerasi mengecil seiring kecepatan
const TSH=r=>r<.3?.6+r*1.33:r<.9?1:1-(r-.9)*4,CAPS=[18,21],PWR=[720,1080],DG=[.0009,.00072,.00103,.00077,.00117],SHU=[.17,.12,.19,.09,.3],SHD=[.14,.1,.15,.09,.24],VCAP=[130,146,130,162,144],
  DF=[.0011,.0018,.0003,.0022,.0005],   // downforce aero: grip ekstra ~ kecepatan^2
  thr=(k,v,rp,g,tg)=>Math.min(GTs[k][g]*TSH(rp),(50+.25*v)*tg*CGR[k]*(k===2?1.15:1)),   // gaya dorong dibatasi traksi ban (wheelspin di gigi rendah / hujan)
  surf=(o,w)=>{const a=Math.abs(o)-TW/2;return a<=0?[1,0]:a<6?[.92,.2]:a<18?[.55-.2*w,.45]:[.36-.12*w,.85]},FO=(a,G)=>1-.2*Math.min(1,Math.max(0,(Math.abs(520*a/G)-1.8)/3)),   // [grip, hambatan]: aspal, kerb, rumput, kerikil/pasir: tidak melambat banyak tapi sangat licin
  HC=H.map((_,i)=>(H[(i+1)%N]-2*H[i]+H[(i+N-1)%N])/(ds*ds)),
  lf=(i,v)=>Math.max(.9,Math.min(1.1,1+HC[i]*v*v*.015)),   // puncak bukit = ban ringan (grip turun), cekungan = ban tertekan (grip naik)
  cornerV=(k,g,kd,bk)=>{const a=k-g*DF[kd];if(a<=1e-6)return 999;const b=.3*g;return(b+Math.sqrt(b*b+4*a*(70*g+(bk||0))))/(2*a)};   // kecepatan tikungan maksimum dari model grip yang SAMA dengan pemain
// ===== PENAMBAH KECEPATAN (satu tempat): [GT, Hypercar, Moto, F1, NASCAR]. Top speed = x faktor, akselerasi = x faktor^2, grip tikungan & rem = x faktor. Kecepatan sama utk pemain & AI.
const SPF=[1.10,1.06,1.10,1.04,1.07];
GMs.forEach((a,k)=>{for(let i=0;i<a.length;i++)a[i]*=SPF[k]});GTs.forEach((a,k)=>{for(let i=0;i<a.length;i++)a[i]*=SPF[k]*SPF[k]});
for(let k=0;k<5;k++){VCAP[k]*=SPF[k];CGR[k]*=SPF[k]}
function doDnf(){if(CAR.on){carDnf();return}pl.dnf=1;pl.w=(Math.random()<.5?-1:1)*2.8;pl.th=0;for(const q in ip)ip[q]=0;closePit(1);$('cd').textContent='';$('pDR').style.display=MP.on?'none':'';$('pz').style.display='flex';showP('pD')}
const CARS=SP,PAINTS=[-1,0xc0392b,0x1b1d21,0xe67e22,0x2e86de,0xf2f2f2,0x27ae60];
const opt={fx:1,dn:1,gfx:'poly',cls:'gt3',mode:'car',steer:'btn',sens:1,trans:'auto',gs:0,bs:0,car:0,paint:0,map:'monza',resume:0,laps:3,nai:22,aicol:1,snd:1,tire:1,cam:0};
try{Object.assign(opt,JSON.parse(localStorage.getItem('prc')||'{}'))}catch(_){}
if(!(opt.car>=0&&opt.car<24))opt.car=0;if(!CLK[opt.cls])opt.cls='gt3';
const sv=()=>{try{localStorage.setItem('prc',JSON.stringify(opt))}catch(_){}},hx=c=>'#'+c.toString(16).padStart(6,'0');
function applyCar(){const i=opt.car,s=veh(i),bk=KD(i)===2,lv=bk?null:teamOf(i),p=PAINTS[opt.paint]??-1,c=p<0?(lv?lv.c:s.c):p;scene.remove(pcar);pcar=bk?mkBike(c,s.a,s.num,true):mkCar(i,c,lv?lv.a:s.a,s.num||63,true,lv);scene.add(pcar);cinfoUp()}
function cinfoUp(){const e=$('cinfo');if(!e||$('carS').hidden)return;const i=opt.car,s=veh(i);e.innerHTML=esc(s.n)+(KD(i)===2?'':'<small>'+esc(teamOf(i).n)+'</small>')}
function buildTeams(){const i=opt.car,bk=KD(i)===2;$('tmW').hidden=bk;if(bk)return;const L=teamsOf(i);if((opt.team|0)>=L.length)opt.team=0;
  $('tmL').innerHTML=L.map((t,q)=>'<div class="cd tm" data-team="'+q+'"><i style="background:'+hx(t.c)+'"><u style="background:'+hx(t.a)+'"></u></i><b>'+esc(t.n)+'</b></div>').join('')}
function mark(){
  
  if(!{poly:1,low:1,med:1,high:1}[opt.gfx])opt.gfx='poly';{const e=$('gfxI');if(e)e.textContent=GFXD[opt.gfx]}if(GFX)GFX.sync();
  {const e=$('dnsw');if(e)e.classList.toggle('on',opt.dn!==0&&opt.dn!=='0')}
  document.body.dataset.st=opt.steer;document.body.dataset.tr=opt.trans;document.body.dataset.gs=String(opt.gs)==='1'?1:0;document.body.dataset.bs=String(opt.bs)==='1'?1:0;
  document.querySelectorAll('[data-opt]').forEach(b=>b.classList.toggle('on',String(opt[b.dataset.opt])===b.dataset.val));
  document.querySelectorAll('[data-car]').forEach(b=>b.classList.toggle('on',+b.dataset.car===opt.car));
  document.querySelectorAll('[data-team]').forEach(b=>b.classList.toggle('on',+b.dataset.team===(opt.team|0)));
  document.querySelectorAll('[data-paint]').forEach(b=>b.classList.toggle('on',+b.dataset.paint===opt.paint));
  document.querySelectorAll('[data-map]').forEach(b=>b.classList.toggle('on',b.dataset.map===MID));
  {if(opt.e24===undefined)opt.e24='0';if(opt.sc===undefined)opt.sc='0';if(opt.wx===undefined)opt.wx='a';const en=!!(opt.endu&&MID==='lemans'&&opt.cls==='wec'),e24=+opt.e24>0&&!en&&!CAR.pick;['lpL','lp'].forEach(i=>$(i).hidden=en||e24);['npL','np'].forEach(i=>$(i).hidden=en);$('enI').hidden=!en;$('e24C').hidden=en||!!CAR.pick;$('wxC').hidden=!!CAR.pick;$('e24W').hidden=!e24;if(e24){$('eh').value=opt.eh===undefined?15:opt.eh;$('ehv').textContent=hh24(opt.eh)}}$('lp').value=opt.laps;$('lvv').textContent=opt.laps;$('np').value=opt.nai;$('npv').textContent=opt.nai;
  $('sn').value=opt.sens*100;$('sv').textContent=Math.round(opt.sens*100)+'%';$('sn2').value=opt.sens*100;{const f=Math.round((opt.fx===undefined?1:opt.fx)*100);$('fx').value=f;$('fx2').value=f;$('fxv').textContent=f+'%';$('fsw').classList.toggle('on',!!(document.fullscreenElement||document.webkitFullscreenElement))}document.querySelectorAll('[data-cls]').forEach(b=>b.classList.toggle('on',b.dataset.cls===opt.cls))}
// ===== RADIO ENGINEER + BENDERA KUNING / MERAH =====
const RAD={last:{},t:0,on:0,pr:0,us:0,os:0,gap:0,tw1:0,tw2:0,fl1:0,fl2:0,fb:0,sp:0,lw:0,q:[],shown:0,cur:null,ylw:0},FLG={y:0,yT:0,zones:[],red:0};
function radShow(msg,kind){const box=$('rad'),d=document.createElement('div');d.className='rm '+(kind||'');const h=document.createElement('b');h.textContent='📻 ENGINEER';d.appendChild(h);d.appendChild(document.createTextNode(msg));box.querySelectorAll('.rm').forEach(e=>e.remove());box.appendChild(d);RAD.shown=performance.now()/1000;RAD.cur=d;setTimeout(()=>{try{d.remove()}catch(_){}if(RAD.cur===d)RAD.cur=null},4200)}
// pesan radio masuk antrean: prioritas rendah (info) jeda 14 dtk, sedang (peringatan) 7 dtk, tinggi (bendera/kritis) langsung; maks 1 pesan tampil
function radio(msg,kind,key,cool,now0){const now=performance.now()/1000;if(key){if(RAD.last[key]&&now-RAD.last[key]<(cool||8))return;RAD.last[key]=now}
  if(now0){radShow(msg,kind);return}
  const pri=kind==='r'||key==='yf'||key==='rf'||key==='rs'||key==='gf'?3:kind==='w'?2:1;RAD.q.push({msg,kind,pri,t:now});if(RAD.q.length>3){RAD.q.sort((x,y)=>y.pri-x.pri||y.t-x.t);RAD.q.length=3}}
function radPump(){if(!RAD.q.length)return;const now=performance.now()/1000;RAD.q=RAD.q.filter(m=>m.pri>=3||now-m.t<14);if(!RAD.q.length)return;RAD.q.sort((x,y)=>y.pri-x.pri||x.t-y.t);const m=RAD.q[0],gap=m.pri>=3?.8:m.pri===2?7:14,vis=RAD.cur&&now-RAD.shown<(m.pri>=3?1.2:4.2);if(vis||now-RAD.shown<gap)return;RAD.q.shift();radShow(m.msg,m.kind)}
function radReset(){Object.assign(RAD,{last:{},t:0,on:0,us:0,os:0,gap:0,tw1:0,tw2:0,fl1:0,fl2:0,fb:0,sp:0,lw:0,q:[],shown:0,cur:null,ylw:0});FLG.y=0;FLG.yT=0;FLG.zones=[];FLG.red=0;try{$('flg').style.display='none'}catch(_){}}

// ===== ENGINEER: info, saran otomatis, dan jawaban saat ditanya =====
function radGaps(){const sp=Math.max(25,Math.hypot(pl.vx,pl.vy));let ah=1e9,bh=1e9;for(const c of ai){if(c.gone||c.pm)continue;const dp=(c.p-pl.pp)*ds;if(dp>0)ah=Math.min(ah,dp);else bh=Math.min(bh,-dp)}return{a:ah<1e8?ah/sp:null,b:bh<1e8?bh/sp:null}}
function radRem(){return ENDU.on?Math.max(0,ENDU.T-pl.tot)/ENDU.lt:Math.max(0,LAPS-pl.pp/N)}
function radTot(){return ai.filter(sg).length+1}
function radPit(){const rem=radRem(),tw=pl.tw,fl=pl.fuel/(FUEL/FLAPS),tl=(1-tw)*TR[pl.tire].l;
 if(tw>.8)return{u:2,t:'Ya! Masuk pit sekarang, ban kritis ('+Math.round(tw*100)+'% aus).'};
 if(fl<.6)return{u:2,t:'Ya! Masuk pit sekarang, bensin hampir habis.'};
 if(wxWrong(pl.tire))return{u:2,t:'Ya. Ban tidak cocok dengan cuaca, ganti ban di pit.'};
 if(tl<rem||fl<rem+.5){const n=Math.max(1,Math.floor(Math.min(tl,fl)-.6));return tw>.55||fl<2?{u:1,t:'Sebaiknya pit dalam 1–2 lap ke depan.'}:{u:0,t:'Belum sekarang. Rencana pit sekitar '+n+' lap lagi.'}}
 return{u:0,t:'Tidak perlu pit. Ban dan bensin cukup sampai finish.'}}
function radPos(){const g=radGaps();return 'P'+rank+' dari '+radTot()+'. '+(g.a!=null?'Depan '+g.a.toFixed(1)+' dtk':'Kamu memimpin')+', '+(g.b!=null?'belakang '+g.b.toFixed(1)+' dtk.':'tidak ada mobil di belakang.')}
function radAdvice(){if(FLG.red)return'Red flag. Tunggu restart.';if(FLG.y)return radPos()+' Yellow flag aktif, jangan menyalip dan jaga 120 km/j.';
 const p=radPit(),g=radGaps();let a;if(p.u>=1)a=p.t;else if(g.a!=null&&g.a<1.2)a='Mobil depan dekat, siapkan serangan di straight berikutnya.';else if(g.b!=null&&g.b<1)a='Mobil belakang menekan, jaga jalur di tikungan.';else if(pl.tw>.5)a='Ban mulai aus, atur gas keluar tikungan.';else a='Ritme bagus, pertahankan.';return radPos()+' '+a}
function radAnswer(k){let m;
 if(k==='pos')m='P'+rank+' dari '+radTot()+', lap '+Math.min(LAPS,Math.max(0,pl.lap)+1)+(LAPS<999?' dari '+LAPS:'')+'.';
 else if(k==='gap')m=radPos();
 else if(k==='pit')m=radPit().t;
 else if(k==='tyre'){const T=TR[pl.tire];m='Ban '+T.n+' sisa '+Math.round((1-pl.tw)*100)+'%, bensin '+pl.fuel.toFixed(1)+' L (±'+(pl.fuel/(FUEL/FLAPS)).toFixed(1)+' lap).'}
 else if(k==='wx'){let w='';try{w=wxLbl().replace(/^[^A-Za-z]+/,'').toLowerCase()}catch(_){}m='Cuaca: '+(w||'cerah')+'.'+(wxWrong(pl.tire)?' Ban kamu tidak cocok, ganti di pit.':' Ban masih cocok.')}
 else if(k==='flag')m=FLG.red?'Red flag, balapan dihentikan.':FLG.y?'Yellow flag aktif di sektor depan. Maks 120 km/j di area itu, jangan menyalip.':'Jalur bersih, tidak ada bendera.';
 else if(k==='plan'){const rem=radRem(),tl=(1-pl.tw)*TR[pl.tire].l,fl=pl.fuel/(FUEL/FLAPS),n=Math.floor(Math.min(tl,fl)-.6);m=rem<=1?'Tinggal '+rem.toFixed(1)+' lap. Habiskan, jangan pit.':(tl>=rem&&fl>=rem+.5)?'Tanpa pit sampai finish. Fokus jaga ban.':'Rencana: pit sekitar '+Math.max(1,n)+' lap lagi, lalu '+(rem>6?'lanjut sampai finish.':'dorong habis-habisan.')}
 else m=radAdvice();
 radio(m,'i',null,0,1)}
function radLap(t,b){if(pl.lap>=0)radio('Lap '+(pl.lap+1)+' selesai: '+fmt(t)+(b&&Math.abs(t-b)<.05?' — lap tercepatmu!':'.'),'g')}
function yzv(i,c){let v=1e9;if(inZone(i))return 50;const B=(120+.3*c.v)*tireGrip(c)*CGR[c.k||0]*.7;for(const j of FLG.zones){const dc=((j-45-i)%N+N)%N;if(dc<70)v=Math.min(v,Math.sqrt(2500+2*B*dc*ds))}return v}
const inZone=i=>{for(const j of FLG.zones){const d=((i-j)%N+N)%N;if(d>N-45||d<=10)return true}return false};
function showFlag(){const f=$('flg');if(FLG.red){f.className='r';f.style.display='block';f.textContent='🔴 RED FLAG — balapan dihentikan'}else if(FLG.y){f.className='';f.style.display='block';f.textContent='🟡 YELLOW FLAG'+(inZone(pl.i)?' · LIMIT 120 km/j':'')}else f.style.display='none'}
function redFlag(L){FLG.red=1;paused=1;radio('🔴 RED FLAG! Kecelakaan beruntun, balapan dihentikan. Semua mobil kembali ke grid dan diperbaiki.','r','rf',1,1);showFlag();
  setTimeout(()=>{if(st!=='race'&&st!=='count')return;paused=0;begin();radio('🏁 Start ulang! Semua mobil sudah diperbaiki.','g','rs',1,1)},3500)}
function flagStep(dt){if(MP.on)return;const L=[];
  for(const c of ai){if(c.gone||c.pm){c.inT=0;continue}c.inT=(c.free||c.cr)?(c.inT||0)+dt:0;if(c.inT>1)L.push({c,j:Math.floor((((c.free?c.ni:c.p)%N)+N)%N)})}
  pl.inT=(pl.cr||pl.dnf)?(pl.inT||0)+dt:0;if(pl.inT>1)L.push({c:pl,j:pl.i});FLG.zones=L.map(q=>q.j);
  if(L.length){FLG.yT=4;if(!FLG.y){FLG.y=1;radio('🟡 Yellow flag di sektor '+(Math.floor(L[0].j/N*3)+1)+'! Kecepatan maks 120 km/j di area itu, jangan menyalip.','y','yf',3)}}
  else if(FLG.y){FLG.yT-=dt;if(FLG.yT<=0){FLG.y=0;radio('🟢 Green flag. Jalur bersih, balapan lanjut.','g','gf',3)}}
  if(!FLG.red&&pl.tot>3){const tot=ai.filter(c=>!c.gone).length+1;if(L.length>=Math.max(3,Math.ceil(tot*.2)))redFlag(L)}
  if(FLG.y&&!pl.dnf&&!pl.cr&&!pl.spec&&inZone(pl.i)){const sp=Math.hypot(pl.vx,pl.vy);if(sp>50.5){const f=Math.exp(-Math.min(2.4,1.3+(sp-50)/25)*dt);pl.vx*=f;pl.vy*=f;radio('⚠️ Yellow flag! Limiter aktif, turunkan ke 120 km/j.','r','ylw',8)}}   // limiter 120 km/j (50 unit/dtk) di area yellow flag
  showFlag()}
function radioStep(dt){RAD.t+=dt;radPump();
  {const R=WX.R,F=WX.F,k=(WX.S&&R>.55?'s':R>=.72?'h':R>=.2?'l':'')+(F>=.35?'f':'');if(k!==RAD.wk){RAD.wk=k;if(RAD.t>8&&k){const T={s:'⛈ Badai petir mendekat! Trek sangat licin, hati-hati.',sf:'⛈ Badai dan kabut tebal! Nyalakan lampu depan, kurangi kecepatan.',h:'🌧 Hujan deras! Pertimbangkan ban WET.',hf:'🌧 Hujan deras dan kabut. Nyalakan lampu depan!',l:'🌦 Hujan ringan mulai turun.',lf:'🌦 Hujan ringan dan kabut. Nyalakan lampu depan!',f:'🌫 Kabut tebal. Nyalakan lampu depan agar terlihat.'};radio(T[k]||'','w','wxn',10)}}
   {const nx=WX.pl.find(c=>c[0]>WX.t&&c[0]-WX.t<28);if(nx){const r=nx[2]>=.72?'hujan deras':nx[2]>=.2?'hujan ringan':'',f=nx[3]>=.35?'kabut':'',s=nx[4]&&nx[2]>=.55?'badai petir':'';const nm=s?(f?'badai petir + kabut':'badai petir'):[r,f].filter(Boolean).join(' + ');if(nm)radio('📡 Prakiraan: '+nm+' akan datang dalam sekitar '+Math.round(nx[0]-WX.t)+' detik.','i','wxf',40)}}
   if(F>.35&&pcar&&!lOn(pcar.userData))radio('Visibilitas rendah! Nyalakan lampu depan.','w','wxl',25)}const r=$('rad');if(r.style.display!=='flex')r.style.display='flex';
  if(!RAD.on){RAD.on=1;RAD.pr=rank;RAD.t=0;radio('Radio check. Start dari P'+rank+', ban '+TR[pl.tire].n+'. Fokus di start!','','start',1)}
  if(RAD.t>6&&rank!==RAD.pr){radio(rank<RAD.pr?'Naik ke P'+rank+'!':'Turun ke P'+rank+'.',rank<RAD.pr?'g':'','pos',25);RAD.pr=rank}
  const tw=pl.tw;if(tw<.15)RAD.tw1=RAD.tw2=0;if(tw>.55&&!RAD.tw1){RAD.tw1=1;radio('Ban '+TR[pl.tire].n+' mulai aus ('+Math.round(tw*100)+'%). Pertimbangkan masuk pit.','w')}if(tw>.8&&!RAD.tw2){RAD.tw2=1;radio('Ban kritis ('+Math.round(tw*100)+'%)! Masuk pit sekarang.','r')}
  const fu=pl.fuel/FUEL;if(fu>.5)RAD.fl1=RAD.fl2=0;if(fu<.25&&!RAD.fl1){RAD.fl1=1;radio('Bensin tinggal '+Math.round(fu*100)+'%. Rencanakan pit stop.','w')}if(fu<.1&&!RAD.fl2){RAD.fl2=1;radio('Bensin kritis! Masuk pit sekarang.','r')}
  if(wxWrong(pl.tire))radio('Ban tidak cocok dengan cuaca. Ganti ban di pit.','w','wx',40);
  if(RAD.t-RAD.gap>45){RAD.gap=RAD.t;radio(radAdvice(),'i','adv',30)}   // saran otomatis berkala (posisi + apa yang harus dilakukan)
  const dm=pl.dm;if(dm){if(dm.fb&&!RAD.fb){RAD.fb=1;radio('Bumper depan lepas! Downforce hilang, mobil lebih licin di kecepatan tinggi.','r')}if(!dm.fb)RAD.fb=0;if(dm.sp&&!RAD.sp){RAD.sp=1;radio('Spoiler belakang rusak.','w')}if(!dm.sp)RAD.sp=0;if(dm.lw&&!RAD.lw){RAD.lw=1;radio('Ban lepas! Bawa pelan ke pit.','r')}if(!dm.lw)RAD.lw=0}
  if(Math.hypot(pl.vx,pl.vy)>25&&Math.abs(pl.ss)>.15&&pl.fa!==undefined){if(pl.fa-pl.ra>.09)RAD.us+=dt;else if(pl.ra-pl.fa>.09)RAD.os+=dt;else{RAD.us=Math.max(0,RAD.us-dt);RAD.os=Math.max(0,RAD.os-dt)}
    if(RAD.us>1.6){RAD.us=0;radio('Understeer: depan kehilangan grip. Coba lunakkan pegas depan di setup.','w','us',45)}if(RAD.os>1.6){RAD.os=0;radio('Oversteer: belakang kehilangan grip. Pelan-pelan di gas, atau lunakkan pegas belakang.','w','os',45)}}}
const SUO={ret:'race'};
function suUi(){const S=suGet(),bal=S.fs-S.rs,F=PSU=suFx(S);$('suF').value=Math.round(S.fs*100);$('suR').value=Math.round(S.rs*100);$('suH').value=Math.round(S.rh*100);
  $('suFv').textContent=Math.round(S.fs*100)+'%';$('suRv').textContent=Math.round(S.rs*100)+'%';$('suHv').textContent=(S.rh<.34?'RENDAH':S.rh>.66?'TINGGI':'SEDANG');
  const st2=bal>.12?['UNDERSTEER','#ff9f43','Depan cenderung melebar di tikungan. Lunakkan pegas depan atau keraskan belakang.']:bal<-.12?['OVERSTEER','#ff5252','Belakang cenderung berputar, terutama saat gas keluar tikungan. Lunakkan pegas belakang atau keraskan depan.']:['NETRAL','#1fbf75','Seimbang. Grip depan dan belakang sama.'];
  $('suBal').innerHTML='<b style="color:'+st2[1]+'">'+st2[0]+'</b><small>Downforce '+(F.df>=1?'+':'')+Math.round((F.df-1)*100)+'% · Grip total '+Math.round(F.gm*100)+'% · Goyang bodi '+Math.round(F.rl*100)+'%</small>';$('suTip').textContent=st2[2]+' Ride height rendah menambah downforce.'}
function suSave(){const o={fs:$('suF').value/100,rs:$('suR').value/100,rh:$('suH').value/100};opt.su=o;PSU=suFx(o);try{sv()}catch(_){}suUi()}
function suOpen(ret){SUO.ret=ret;show('suS');$('suG').hidden=ret!=='race';suUi()}
function show(id){document.querySelectorAll('#mn .sc').forEach(s=>s.hidden=s.id!==id);$('mn').classList.toggle('cs',id==='carS');$('cinfo').hidden=id!=='carS';if(id==='mpS')MP.ctx=1;if(id==='m0'||id==='offS'||id==='crC'||id==='crS')MP.ctx=0;if(id==='m0'||id==='offS')CAR.pick=0;if(id==='carS'){buildCars();mark();$('bgo').hidden=!!(MP.pk||MP.ctx);$('bk').hidden=!!(MP.pk||MP.ctx);carUi();cinfoUp()}if(id==='mpS')mpInfo();if(id==='crS')carHub();if(id==='crC')carPickUi()}
$('pr').innerHTML=PAINTS.map((h,i)=>'<span class="ch" data-paint="'+i+'" style="background:'+(h<0?'conic-gradient(#c0392b,#f1c40f,#27ae60,#2e86de,#c0392b)':hx(h))+'"></span>').join('');
$('mn').onclick=e=>{
  const g=e.target.closest('[data-go]'),o=e.target.closest('[data-opt]'),c=e.target.closest('[data-car]');
  if(g)show(g.dataset.go);
  if(o){opt[o.dataset.opt]=o.dataset.val;sv();mark()}
  if(c){opt.car=+c.dataset.car;opt.team=0;buildTeams();applyCar();sv();mark()}
  {const t=e.target.closest('[data-team]');if(t){opt.team=+t.dataset.team;applyCar();sv();mark()}}
  if(e.target.id==='bgo'){if(CAR.pick)carNew();else suOpen('race')}
  const pt=e.target.closest('[data-paint]'),mq=e.target.closest('[data-map]');
  if(pt){opt.paint=+pt.dataset.paint;applyCar();sv();mark()}
  if(mq){const nx=opt.mode==='moto'?'carS':'clsS';opt.endu=0;opt.map=mq.dataset.map;if(opt.map!==MID){opt.resume=nx;sv();location.reload();return}sv();show(nx)}
  const md=e.target.closest('[data-mode]'),cl=e.target.closest('[data-cls]');
  if(md){opt.endu=0;opt.mode=md.dataset.mode;opt.cls=opt.mode==='moto'?'moto':(opt.cls==='moto'?'gt3':opt.cls);sv();show('mapS')}
  if(cl){opt.endu=0;opt.cls=cl.dataset.cls;sv();show('carS')}};
$('pz').onclick=e=>{const o=e.target.closest('[data-opt]'),g=e.target.closest('[data-pg]');
  if(o){opt[o.dataset.opt]=o.dataset.val;sv();mark()}if(g)showP(g.dataset.pg);
  if(e.target.id==='pR')setPause(0);
  if(e.target.id==='pDR')begin();if(e.target.id==='pDQ')toMenu();
  if(e.target.id==='pQ'){if(!pq){pq=1;e.target.textContent=MP.on?'YAKIN KELUAR? TEKAN LAGI':'YAKIN RETIRE? TEKAN LAGI'}else{pq=0;MPP=0;if(MP.on)toMenu();else retire()}}};
$('fx').oninput=$('fx2').oninput=e=>{opt.fx=e.target.value/100;sv();mark()};
function toggleFS(){const d=document,e=d.documentElement;try{const f=d.fullscreenElement||d.webkitFullscreenElement,p=f?(d.exitFullscreen||d.webkitExitFullscreen).call(d):(e.requestFullscreen||e.webkitRequestFullscreen).call(e);if(p&&p.catch)p.catch(()=>{})}catch(_){}}
$('fsw').onclick=toggleFS;$('pFS').onclick=toggleFS;$('dnsw').onclick=()=>{opt.dn=(opt.dn===0||opt.dn==='0')?1:0;sv();mark()};['fullscreenchange','webkitfullscreenchange'].forEach(v=>document.addEventListener(v,mark));
$('sn2').oninput=e=>{opt.sens=e.target.value/100;sv();mark()};
$('kP').onpointerdown=e=>{e.preventDefault();setPause(1)};
addEventListener('keydown',e=>{if(e.key==='p'||e.key==='P'||e.key==='Escape')setPause(!(paused||MPP))});
$('sn').oninput=e=>{opt.sens=e.target.value/100;sv();mark()};
$('lp').oninput=e=>{opt.laps=+e.target.value;sv();mark()};$('np').oninput=e=>{opt.nai=+e.target.value;sv();mark()};
const tireGrip=(c=pl)=>{const t=TR[c.tire],w=c.tw;return Math.max(.4,t.g*(1-.3*Math.min(w,1)**1.5-Math.max(0,w-1)*.5)*wetG(c.tire,WX.wt))};
function pitUI(){document.querySelectorAll('#pT button').forEach(b=>b.classList.toggle('on',+b.dataset.t===pit.t));$('pF').classList.toggle('on',!!pit.f);$('pFv').textContent=pit.f?'YA':'TIDAK';$('pt').textContent=pit.on?Math.max(0,pit.tm).toFixed(1)+'s':'';{const d=pl.dm,w=d&&d.lw;$('pRP').classList.toggle('on',!!pit.r);$('pRv').textContent=pit.r?'YA':'TIDAK';$('pRt').textContent=w?'(35 dtk, wajib)':d&&d.h>.02?'(30 dtk)':'(tidak rusak)'}}
function openPit(){pit.on=1;pit.tm=10;pit.t=-1;pit.f=0;pit.r=(pl.dm&&pl.dm.lw)?1:0;$('pit').hidden=false;pitUI()}
function closePit(cancel){pit.on=0;$('pit').hidden=true;if(cancel){pit.t=-1;pit.f=0;pit.r=0}}
$('pit').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.t!==undefined){const t=+b.dataset.t;pit.t=pit.t===t?-1:t}else if(e.target.closest('#pF'))pit.f^=1;else if(e.target.closest('#pRP')){if(pl.dm&&!pl.dm.lw&&pl.dm.h>.02)pit.r^=1}else if(e.target.id==='pOK')closePit(0);pitUI()};
addEventListener('keydown',e=>{if(!pit.on)return;if(/^[1-5]$/.test(e.key)){const t=+e.key-1;pit.t=pit.t===t?-1:t}else if(e.key==='f'||e.key==='F')pit.f^=1;else if(e.key==='x'||e.key==='X'){if(pl.dm&&!pl.dm.lw&&pl.dm.h>.02)pit.r^=1}else if(e.key==='Enter')closePit(0);else return;pitUI()});
// jalur pit: mobil berjalan "di rel" (auto) dengan batas kecepatan: lajur cepat -> masuk stall -> servis -> keluar stall -> keluar pit
// fase pm: 1 lajur cepat, 2 masuk stall, 3 servis, 4 keluar stall, 0 selesai
// ===== KRU PIT: keluar saat mobil masuk stall; urutan servis = PERBAIKI (palu) dulu, baru GANTI BAN, lalu BENSIN. Berlaku player & bot =====
const CBX=new THREE.BoxGeometry(1,1,1),CHD=new THREE.SphereGeometry(1,10,8),CPANT=new THREE.MeshPhongMaterial({color:0x1b1d22}),CHELM=new THREE.MeshPhongMaterial({color:0xf2f2f2}),
  CGUN=new THREE.MeshPhongMaterial({color:0xff7a00}),CHAM=new THREE.MeshPhongMaterial({color:0x8a8e96}),CFUEL=new THREE.MeshPhongMaterial({color:0xd8261b}),CREWS=new Map();
const MANC=new Map(),MANT=new Map();
function manGeo(sh){let G=MANC.get(sh);if(G)return G;
  const col=new THREE.Color(sh),dk=col.clone().multiplyScalar(.5).getHex(),SK=0xe3b48f,BL=0x15171c,WH=0xf4f5f7,VZ=0x0a1018,GL=0x1a1a1f,
    mk=P=>{const g=gmerge(P);P.forEach(x=>x[3]&&x[0].dispose());return g},
    T=(P,rt,rb,h,x,y,z,hex,sx,sz)=>P.push([new THREE.CylinderGeometry(rt,rb,h,12,1),pmat(x,y,z,sx||1,1,sz||1),hex,1]),
    S=(P,x,y,z,a,b,c,hex)=>P.push([GU_S,pmat(x,y,z,a,b,c),hex,0]),L=[],Z=[],A=[];
  T(L,.98,.82,3.2,0,-1.6,0,dk);S(L,0,-3.25,.12,.88,.88,.92,dk);T(L,.78,.64,3,0,-4.75,0,dk);S(L,0,-6.1,.6,.96,.62,1.55,BL);T(L,.88,.88,.45,0,-1,0,sh);
  T(Z,2.6,2.05,5.8,0,2.9,0,sh,1,.72);T(Z,2.5,2.44,.8,0,3.9,0,WH,1,.72);T(Z,2.18,2.18,.55,0,.3,0,BL,1,.72);T(Z,.75,.8,.9,0,6.25,0,SK);
  S(Z,0,7.4,0,1.5,1.7,1.6,SK);S(Z,0,7.8,-.05,2.08,2,2.2,WH);T(Z,1.74,1.74,.32,0,8.8,0,sh,1,1.06);S(Z,0,7.55,.75,1.88,.62,1.62,VZ);S(Z,0,6.65,1,1.25,.7,1.05,WH);
  S(Z,-3.1,5.25,0,1.3,1.25,1.25,sh);S(Z,3.1,5.25,0,1.3,1.25,1.25,sh);
  T(A,.9,.74,2.8,0,-1.4,0,sh);S(A,0,-2.8,0,.76,.76,.76,sh);T(A,.7,.58,2.6,0,-4.1,0,sh);T(A,.66,.66,.36,0,-5.15,0,WH);S(A,0,-5.55,.1,.8,.82,.88,GL);
  G={leg:mk(L),torso:mk(Z),arm:mk(A)};MANC.set(sh,G);return G}
function manTool(role){if(role!=='h'&&role!=='t'&&role!=='f')return null;if(MANT.has(role))return MANT.get(role);
  const P=[],T=(rt,rb,h,x,y,z,hex,rx)=>P.push([new THREE.CylinderGeometry(rt,rb,h,10,1),pmat(x,y,z,1,1,1,rx||0,0,0),hex,1]);
  if(role==='t'){T(.62,.62,3.2,0,0,1.4,0xff7a00,Math.PI/2);T(.36,.36,1.7,0,-1.1,.5,0x222428);T(.5,.5,.8,0,0,3.3,0x9aa0aa,Math.PI/2);T(.22,.22,1.6,0,.7,-.6,0x15161a,.5)}
  else if(role==='f'){T(.62,.62,3.4,0,0,1.6,0xd8261b,Math.PI/2);T(.36,.36,1.3,0,0,3.7,0x8a8e96,Math.PI/2);T(.32,.32,1.5,0,-1,.6,0x222428)}
  else{T(.28,.28,4.6,0,-2.1,0,0x8a8e96);P.push([GU_B,pmat(0,-4.5,0,2.7,1.5,1.5),0x6b7078,0])}
  const g=gmerge(P);P.forEach(x=>x[3]&&x[0].dispose());MANT.set(role,g);return g}
function mkMan(suit,role){
  const G=manGeo(suit.color.getHex()),g=new THREE.Group(),up=new THREE.Group(),legL=new THREE.Group(),legR=new THREE.Group(),armL=new THREE.Group(),armR=new THREE.Group();
  g.rotation.order='YXZ';up.position.set(0,6.2,0);legL.position.set(-.95,6.2,0);legR.position.set(.95,6.2,0);armL.position.set(-3.2,5.2,0);armR.position.set(3.2,5.2,0);
  legL.add(new THREE.Mesh(G.leg,MVM));legR.add(new THREE.Mesh(G.leg,MVM));armL.add(new THREE.Mesh(G.arm,MVM));armR.add(new THREE.Mesh(G.arm,MVM));
  up.add(new THREE.Mesh(G.torso,MVM),armL,armR);g.add(legL,legR,up);
  const tg=manTool(role);if(tg){const tool=new THREE.Mesh(tg,MVM);tool.position.set(0,-5.2,0);armR.add(tool)}
  return{g,up,legL,legR,armL,armR,role,x:0,z:0,wps:[],walk:0,face:0,prop:null,prop2:null,done:0,ln:0}}
function mkWProp(m,t,side){const u=m.userData,g=new THREE.Group(),inner=new THREE.Mesh(u.G.W,MD),rg=new THREE.Mesh(RGG,TRM[t]||TRM[1]);
  g.rotation.order='YXZ';g.add(inner);if(!u.bk){rg.position.x=side*1.43;rg.rotation.y=side*Math.PI/2;g.add(rg)}if(u.wSr)g.scale.set(u.wSx,u.wSr,u.wSr);scene.add(g);return{g,inner}}
// ===== KRU PIT PER KELAS (player & bot) =====
// F1: 20 kru, 4 ganti ban, 2 dtk, dongkrak manual depan+belakang | WEC/GT3/Hypercar/NASCAR: 11 kru, 2 ganti ban, 18 dtk, piston udara di samping, bensin 7 dtk dulu
// MotoGP: 5 kru, 2 ganti ban, 7 dtk, standar depan+belakang di as roda. Urutan: PERBAIKI (palu) -> ISI BENSIN -> GANTI BAN
const PF={f1:{tt:2,ft:0,n:20},moto:{tt:7,ft:0,n:5},end:{tt:18,ft:7,n:11}},pfOf=k=>k===3?PF.f1:k===2?PF.moto:PF.end,
  CCYL=new THREE.CylinderGeometry(.7,.7,1,10),CHOSE=new THREE.MeshBasicMaterial({color:0xd8261b}),CRIG=new THREE.MeshPhongMaterial({color:0x9c1c14});
function crewDrop(cr){cr.men.forEach(q=>scene.remove(q.g));cr.ex.forEach(o=>scene.remove(o));
  if(cr.m){const u=cr.m.userData;u.cw=[0,0,0,0];u.lf=u.lr=u.shk=0}CREWS.delete(cr.E)}
function crewClear(){for(const cr of[...CREWS.values()])crewDrop(cr)}
// logika servis (selalu jalan, juga untuk mobil jauh): perbaikan -> body pulih; ban terpasang -> kompon baru
function svcLogic(E,isP){const el=E.svT-E.sv;if(!(E.svT<500))return;const rep=E.rep||0,ft=E.ft||0;
  if(rep>0&&!E.rd&&el>=rep){E.rd=1;if(isP){if(pit.r){repairCar(pl);pit.r=0}}else if(E.rp){E.rp=0;repairCar(E)}}
  if(E.tt>0&&!E.tm&&el>=rep+ft+E.tt*.9){E.tm=1;if(isP){if(pit.t>=0)pl.tire=pit.t}else if(E.nt!=null)E.tire=E.nt}}
function crewNew(E,body,isP,m){
  const s=E.sx,a0=Math.atan2(TX[s],-TY[s]),P0x=X[s]+NX[s]*PSD*SLC,P0y=Y[s]+NY[s]*PSD*SLC,fx=Math.sin(a0),fy=-Math.cos(a0),rx=Math.cos(a0),ry=Math.sin(a0),
    fw=(lx,lf)=>({x:P0x+rx*lx+fx*lf,z:P0y+ry*lx+fy*lf}),u=m.userData,bk=!!u.bk,kd=bk?2:body.k,P=pfOf(kd),wh=bk?[[0,-6.9],[0,6.8]]:u.wh.map(q=>[q[0].position.x,q[0].position.z,q[0].position.y]),hw=bk?0:SP[u.kk].w/2*CSC[0],
    col=u.bP&&u.bP.material&&u.bP.material.color?u.bP.material.color:new THREE.Color(0x2a5bd7),suit=new THREE.MeshPhongMaterial({color:col}),men=[],ex=[],
    cr={E,body,isP,m,men,ex,st:0,t:0,s,a0,fw,bk,kd,wh,hw,pis:[],props:{},t0:isP?pl.tire:E.tire,t1:isP?(pit.t>=0?pit.t:pl.tire):(E.nt!=null?E.nt:E.tire)},
    sd0=x=>Math.sign(x)||PSD,far=sd=>sd!==PSD,L=[],spot=(q,i)=>bk?fw(PSD*10,-wh[i][1]):fw(q.sd*(Math.abs(wh[i][0])+4.8),-wh[i][1]);
  cr.spot=spot;
  if(E.tt>0){   // ganti ban: F1 1 orang per roda, motor 1 per roda, mobil endurance 1 orang per sisi (depan lalu belakang)
    if(bk)wh.forEach((w,i)=>L.push({r:'t',sets:[i],sd:PSD}));
    else if(kd===3)wh.forEach((w,i)=>L.push({r:'t',sets:[i],sd:sd0(w[0])}));
    else[-1,1].forEach(sd=>L.push({r:'t',sets:sd<0?[0,2]:[1,3],sd}));
    if(kd===3){L.push({r:'j',work:fw(0,26),lf:26});L.push({r:'j',work:fw(0,-27),lf:-27})}
    else if(bk){L.push({r:'j',work:fw(0,17),lf:17});L.push({r:'j',work:fw(0,-17),lf:-17})}
    else[-1,1].forEach(sd=>L.push({r:'j',sd,work:fw(sd*(hw+9),0),lf:0}))}
  if(E.ft>0)L.push({r:'f',work:fw(PSD*13,-16),lf:-16});
  if(E.rep>0){const nh=Math.min(2,Math.max(0,P.n-L.length));if(nh>0)L.push({r:'h',work:fw(PSD*14,15),lf:15});if(nh>1)L.push({r:'h',work:fw(PSD*14,-12),lf:-12})}
  while(L.length<P.n)L.push({r:'w'});
  let wi=0;
  L.forEach((d,i)=>{const q=mkMan(suit,d.r);q.d=d;q.sd=d.sd||PSD;q.home=fw(PSD*34,(i-P.n/2)*3);
    if(d.r==='t'){q.sets=d.sets;q.work=spot(q,d.sets[0]);q.rt=far(q.sd)&&!bk?[fw(0,31)]:[];q.wait=q.rt.length?fw(PSD*18,31):fw(PSD*18,-wh[d.sets[0]][1])}
    else if(d.r==='w'){q.wait=fw(PSD*(20+(wi%3)*6),((wi/3|0)-2)*5);q.work=q.wait;q.rt=[];wi++}
    else{q.work=d.work;q.rt=d.sd&&far(d.sd)?[fw(0,31)]:[];q.wait=q.rt.length?fw(PSD*18,31):fw(PSD*18,d.lf)}
    q.x=q.home.x;q.z=q.home.z;q.wps=[q.wait];scene.add(q.g);men.push(q)});
  u.cw=[0,0,0,0];u.lf=u.lr=0;
  // dongkrak: piston udara (mobil), jack manual (F1), standar as roda (motor)
  const pis=(x,lf,top,e)=>{const g=new THREE.Group(),rod=new THREE.Mesh(CCYL,CHAM),bs=new THREE.Mesh(CBX,CPANT),hs=new THREE.Mesh(CCYL,CPANT),rg=new THREE.Mesh(CCYL,CGUN);bs.scale.set(4,.7,4);bs.position.y=.35;hs.scale.set(1.9,2.2,1.9);hs.position.y=1.6;rg.scale.set(2.05,.3,2.05);rg.position.y=2.55;g.add(rod,bs,hs,rg);g.rod=rod;g.visible=false;scene.add(g);ex.push(g);const p=fw(x,lf);cr.pis.push({g,x:p.x,z:p.z,top,e})};
  if(E.tt>0){if(kd===3){pis(0,17,2.2,'f');pis(0,-14,2.4,'r');cr.hd=[0,1].map(()=>{const h=new THREE.Mesh(CBX,CHAM);h.visible=false;scene.add(h);ex.push(h);return h})}
    else if(bk){pis(-PSD*2.8,6.9,3.1,'f');pis(-PSD*2.8,-6.8,3.1,'r')}
    else[-1,1].forEach(sd=>[6,-6].forEach(z=>pis(sd*(hw-.8),z,2.5,z>0?'f':'r')))}
  if(E.ft>0){const rig=new THREE.Mesh(CBX,CRIG),r0=fw(PSD*27,-16),hs=new THREE.Mesh(CBX,CHOSE);rig.scale.set(5,6,5);rig.position.set(r0.x,hxy(r0.x,r0.z,s)+3,r0.z);rig.rotation.y=-a0;scene.add(rig);ex.push(rig);
    hs.visible=false;scene.add(hs);ex.push(hs);cr.hose=hs;cr.hs={a:r0,b:fw(PSD*(hw+.2),-10)}}
  CREWS.set(E,cr);return cr}
// animasi satu roda: g<0 belum disentuh, 0..1 sedang dikerjakan, >1 selesai. Ban lama copot & menggelinding keluar, ban baru dipasang
function wAnim(cr,i,g,dt){
  const m=cr.m,u=m.userData,w=cr.wh[i],sd=cr.bk?PSD:(Math.sign(w[0])||1),P=cr.props,b=cr.fw(w[0],-w[1]),lh=w[1]<0?u.lf:u.lr,rx=Math.cos(cr.a0),ry=Math.sin(cr.a0),
    hr=w[2]||3,fl=1.4*(u.wSx||1),   // tinggi poros roda & setengah lebar ban (sesuai mobil)
    put=(p,off,y,tz)=>{const cx=b.x+rx*sd*off,cz=b.z+ry*sd*off;p.g.position.set(cx,hxy(cx,cz,cr.s)+y,cz);p.g.rotation.set(0,-cr.a0,sd*tz)},
    sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  u.cw[i]=g>=.14&&g<.86?1:0;
  // ban lama: mur dilepas (ditarik lurus dari hub) -> diangkat & dibawa keluar -> diletakkan rebah dan bergoyang kecil
  if(g>=.14){let o=P['o'+i];if(!o){o=P['o'+i]=mkWProp(m,cr.t0,sd);cr.ex.push(o.g)}
    const k=Math.min(1,(g-.14)/.36),pop=Math.min(1,(g-.14)/.05),ke=sm(k),off=2.5*pop+12.5*ke,y=fl+(hr+lh-fl)*(1-ke)+Math.sin(ke*Math.PI)*4,land=g>.5?Math.sin((g-.5)*55)*Math.exp(-(g-.5)*14)*.16:0;
    put(o,off,y,ke*Math.PI/2+land);o.inner.rotation.x+=dt*10*(1-ke)}
  // ban baru: meluncur rebah ke mobil, lalu diangkat & ditegakkan ke hub, baru dipasang
  let n=P['n'+i];
  if(g>=.5&&g<.86){if(!n){n=P['n'+i]=mkWProp(m,cr.t1,sd);cr.ex.push(n.g)}
    const k=(g-.5)/.36,e1=sm(k/.55),e2=sm((k-.5)/.5);put(n,15*(1-e1),fl+(hr+lh-fl)*e2,(1-e2)*Math.PI/2)}
  else if(n){scene.remove(n.g);delete P['n'+i]}
  if(g>=.86&&u.rg&&u.rg[i])u.rg[i].material=TRM[cr.t1]||TRM[1]}
function crewStep(dt){
  const ents=[];if(pl.auto&&pl.rl&&pl.rl.pm>=1)ents.push([pl.rl,pl,1]);for(const c of ai)if(c.pm>=1&&!c.gone)ents.push([c,c,0]);
  const live=new Set();
  for(const[E,body,isP]of ents){live.add(E);if(E.pm===3&&!E.keep)svcLogic(E,isP);
    if(CREWS.has(E)||E.keep||!E.need||E.pm<2||!(E.svT<500)||E.tt===undefined)continue;
    const m=meshOf(body);if(!m||(body.x-pl.x)**2+(body.y-pl.y)**2>1.6e6)continue;crewNew(E,body,isP,m)}
  for(const cr of[...CREWS.values()]){const E=cr.E,m=cr.m,u=m.userData,kd=cr.kd,fw=cr.fw,tn=(cr.t+=dt);
    if(cr.st===0&&E.pm===3){cr.st=1;cr.men.forEach(q=>{q.wps=[...q.rt,q.work]})}
    if(cr.st<2&&(!live.has(E)||E.pm===4||E.pm===0||(E.pm===1&&!E.need))){cr.st=2;const o=fw(0,0),fx=Math.sin(cr.a0),fy=-Math.cos(cr.a0);
      cr.men.forEach(q=>{const lf=(q.x-o.x)*fx+(q.z-o.z)*fy;q.wps=q.rt.length?[fw(q.sd*(cr.hw+14),lf),fw(q.sd*(cr.hw+14),31),fw(0,31),q.home]:[q.home]})}
    const el=E.svT-E.sv,rep=E.rep||0,ft=E.ft||0,tt=E.tt||0,sv=cr.st===1&&E.pm===3,inRep=sv&&el<rep,inFuel=sv&&!inRep&&el<rep+ft,f=tt>0?(el-rep-ft)/tt:-1,act=sv&&tt>0&&f>=0&&f<=1;
    let allHome=cr.st===2;
    // dongkrak naik/turun: F1 depan dulu lalu belakang, mobil endurance & motor serentak
    let tf=0,tr=0;if(act){if(kd===3){tf=f>.03&&f<.94?2.4:0;tr=f>.06&&f<.94?2.4:0}else tf=tr=(f>.05&&f<.95)?(cr.bk?2.2:4.2):0}
    const ks=Math.min(1,dt*(kd===3?16:7));u.lf+=(tf-u.lf)*ks;u.lr+=(tr-u.lr)*ks;u.shk=inRep?.5:0;
    for(const p of cr.pis){const lh=p.e==='f'?u.lf:u.lr,on=cr.st===1&&tt>0&&f>-.02&&f<1.02;p.g.visible=on;
      if(on){p.g.position.set(p.x,hxy(p.x,p.z,cr.s),p.z);p.g.rotation.y=-cr.a0;p.g.rod.scale.y=p.top+lh;p.g.rod.position.y=(p.top+lh)/2}}
    const gw=(n,j)=>{if(!(tt>0)||f<0)return -1;if(f>=1)return 2;const x=(f-.1)/.8;if(x<0)return -1;const g=x*n-j;return g<0?-1:g>=1?2:g};
    for(const q of cr.men)if(q.d.r==='t'&&cr.st<2)q.sets.forEach((idx,j)=>wAnim(cr,idx,gw(q.sets.length,j),dt));
    for(const q of cr.men){const d=q.d;
      if(d.r==='t'&&cr.st===1&&q.sets.length>1){const n=q.sets.length,x=f>=1?1:f>=0&&act?(f-.1)/.8:-1,ci=x<0?0:Math.min(n-1,Math.floor(x*n));if(q.ci!==ci){q.ci=ci;if(ci>0)q.wps=[cr.spot(q,q.sets[ci])]}}
      const w=q.wps[0];let mv=false;
      if(w){const dx=w.x-q.x,dz=w.z-q.z,dd=Math.hypot(dx,dz);if(dd<.8)q.wps.shift();else{const sp=Math.min(dd,50*dt);q.x+=dx/dd*sp;q.z+=dz/dd*sp;q.g.rotation.y=Math.atan2(dx,dz);mv=true;q.walk+=dt*14}}
      const gy=hxy(q.x,q.z,cr.s);q.g.position.set(q.x,gy,q.z);
      if(mv){const sw=Math.sin(q.walk)*.7;q.legL.rotation.x=sw;q.legR.rotation.x=-sw;q.armL.rotation.x=-sw*.8;q.armR.rotation.x=sw*.8;q.g.position.y=gy+Math.abs(Math.sin(q.walk))*.5;q.ln=.12}
      else{q.legL.rotation.x=q.legR.rotation.x=0;q.armL.rotation.x=q.armR.rotation.x=0;q.ln=0;
        if(cr.st===1){const o=fw(0,0);q.g.rotation.y=Math.atan2(o.x-q.x,o.z-q.z);
          if(d.r==='h'){if(inRep){q.armR.rotation.x=-2.3+(Math.sin(tn*14+q.x)*.5+.5)*1.9;q.armL.rotation.x=-.9;q.ln=.5}}
          else if(d.r==='f'){if(inFuel){q.armR.rotation.x=-1.2+Math.sin(tn*6)*.15;q.armL.rotation.x=-1.0;q.g.position.y=gy-1.2;q.ln=.35}}
          else if(d.r==='t'){const g=gw(q.sets.length,q.ci||0);
            if(tt>0&&f>-.05&&f<1.05){q.g.position.y=gy-3;q.ln=.55;q.legL.rotation.x=-1.5;q.legR.rotation.x=-.4;q.armR.rotation.x=q.armL.rotation.x=-1.4;
              if(g>=0&&g<.14||g>.86&&g<1)q.armR.rotation.x+=Math.sin(tn*55)*.12;else if(g>=.14&&g<.86)q.armR.rotation.x=-2+Math.sin(tn*9)*.2}
            else q.armL.rotation.x=-.5}
          else if(d.r==='j'){if(act){if(kd===3||cr.bk){q.armR.rotation.x=q.armL.rotation.x=-1.3+(f<.1||f>.9?Math.sin(tn*12)*.2:0)}
              else if(f<.1||f>.9){q.g.position.y=gy-2;q.ln=.5;q.armR.rotation.x=-1.5+Math.sin(tn*10)*.2;q.armL.rotation.x=-1}}}
          else q.armL.rotation.x=-.6}}
      q.up.rotation.x+=((q.ln||0)-q.up.rotation.x)*Math.min(1,dt*9);
      if(cr.st===2&&q.wps.length)allHome=false}
    if(kd===3&&cr.hd)cr.men.filter(q=>q.d.r==='j').forEach((q,n)=>{const h=cr.hd[n],p=cr.pis[n];if(!h||!p)return;h.visible=p.g.visible;
      if(h.visible){const py=hxy(p.x,p.z,cr.s)+p.top+(n?u.lr:u.lf),hy=hxy(q.x,q.z,cr.s)+7,len=Math.hypot(q.x-p.x,hy-py,q.z-p.z);h.position.set((p.x+q.x)/2,(py+hy)/2,(p.z+q.z)/2);h.scale.set(.5,.5,len);h.lookAt(q.x,hy,q.z)}});
    if(cr.hose){const h=cr.hose;h.visible=inFuel;if(inFuel){const a=cr.hs.a,b=cr.hs.b,ay=hxy(a.x,a.z,cr.s)+5,by=hxy(b.x,b.z,cr.s)+4.6;
      h.position.set((a.x+b.x)/2,(ay+by)/2,(a.z+b.z)/2);h.scale.set(.5,.5,Math.hypot(b.x-a.x,by-ay,b.z-a.z));h.lookAt(b.x,by,b.z);h.material.color.setHex(((tn*9)|0)&1?0xff7a3c:0xd8261b)}}
    if(cr.st===2&&allHome)crewDrop(cr)}}
function pitRun(c,dt,cap){
  const pw=((c.p%N)+N)%N,z=pz(Math.floor(pw));let dp=c.sx-pw;if(dp>N/2)dp-=N;if(dp<-N/2)dp+=N;const dist=dp*ds;
  const fl=Math.floor(pw),i1=(fl+1)%N,fr=pw-fl;let vt=Math.min(PL,cap),lat=PO[fl]+(PO[i1]-PO[fl])*fr;   // offset lajur diinterpolasi, bukan per-sampel
  const dl=(PO[i1]-PO[fl])/ds*c.v;   // laju perubahan offset lajur di rampa (feed-forward)
  if(c.pm===1&&c.need&&dist<54&&dist>-12)c.pm=2;
  if(c.pm===2){lat=PSD*SLC;vt=Math.min(vt,Math.sqrt(120*Math.max(0,dist)));if(dist<=.8&&c.v<3){c.pm=3;c.v=0;c.sv=c.keep?999:c.svT}}
  else if(c.pm===3){lat=PSD*SLC;vt=0;c.sv-=dt;if(c.sv<=0){c.ev=1;c.pm=4;c.need=0}}
  else if(c.pm===4){if(Math.abs(c.o-lat)<2.5)c.pm=1}
  c.v=c.pm===3?0:Math.max(0,c.v+Math.max(-110*dt,Math.min(60*dt,vt-c.v)));
  c.p+=c.v*dt/ds;
  c.ov=Math.max(-30,Math.min(30,(c.pm>=2?0:dl)+(lat-c.o)*(c.pm>=2?2.4:8)));c.o+=c.ov*dt;   // laju samping analitis: halus, tidak bergetar
  if(c.pm!==3&&c.pm&&z>=PZL-1)c.pm=0}
function pitStep(dt,o,vf){
  const i=pl.i;
  if(!pl.auto){   // masuk lajur pit: auto-drive menyala dan menu pit muncul (10 detik)
    if(pz(i)<PZL-40&&PSD*o>TW/2+10&&Math.abs(o-PO[i])<12){
      const f=((pl.x-X[i])*TX[i]+(pl.y-Y[i])*TY[i])/ds;
      pl.auto=1;pl.rl={p:pl.pp+f,o:o,v:Math.max(0,vf),ov:0,yo:0,pm:1,sx:(PZS+STK(PST))%N,need:0,sv:0,svT:0,ev:0,x:0,y:0,a:0};openPit()}
    return}
  const r=pl.rl;let cap=PL;
  if(pit.on){pit.tm-=dt;if(pit.tm<=0)closePit(0);else $('pt').textContent=pit.tm.toFixed(1)+'s'}
  if(r.pm===1){if(pl.ret){r.need=1;r.keep=1;r.svT=999}else if(pit.t>=0||pit.f||pit.r){r.need=1;r.rep=pit.r?(pl.dm&&pl.dm.lw?35:30):0;r.tt=pit.t>=0?pfOf(pl.k).tt:0;r.ft=pit.f?pfOf(pl.k).ft:0;r.svT=r.rep+r.tt+r.ft;void((pit.t>=0?3.5:0)+(pit.f?2.5:0))}else r.need=0}
  for(const c of ai){if(!c.pm||c.pm===3)continue;let dp=(c.p-r.p)%N;if(dp>N/2)dp-=N;else if(dp<-N/2)dp+=N;const g=dp*ds-32;
    if(g>-14&&g<120&&Math.abs(c.o-r.o)<9)cap=Math.min(cap,c.v+Math.sqrt(200*Math.max(0,g-6)))}
  pitRun(r,dt,cap);
  if(r.pm>=2&&pit.on)closePit(0);
  if(r.ev){r.ev=0;if(pit.r){repairCar(pl);pit.r=0}if(pit.t>=0){pl.tire=pit.t;pl.tw=0}if(pit.f)pl.fuel=FUEL;pit.t=-1;pit.f=0;$('cd').textContent=''}
  apos(r);const q=Math.floor(((r.p%N)+N)%N);
  pl.x=r.x;pl.y=r.y;pl.a=r.a;pl.w=0;pl.ss*=.8;pl.vx=TX[q]*r.v+NX[q]*r.ov;pl.vy=TY[q]*r.v+NY[q]*r.ov;
  if(!r.pm){pl.auto=0;pl.rl=null;closePit(1);$('cd').textContent=''}   // keluar lajur pit: auto mati, kontrol kembali
}
// kamera: chase (default), hood, roof, bumper + cermin belakang (tengah, kiri, kanan)
const CN=['CHASE','HOOD','ROOF','BUMP','COCKPIT'],CAMP=[null,[0,8.6,-8],[0,12.6,2],[0,3.2,-21.5],[0,8.6,-8]],rc=new THREE.PerspectiveCamera(30,1,2,3000),mr=$('mr');
const setCam=n=>{opt.cam=n;sv();$('kC').textContent=CN[n]};
$('kC').onpointerdown=e=>{e.preventDefault();setCam(((+opt.cam||0)+1)%4)};
addEventListener('keydown',e=>{if(e.key==='c'||e.key==='C')setCam(((+opt.cam||0)+1)%4)});
// ===== LAMPU MANUAL: AUTO (nyala sendiri saat malam) -> ON (selalu nyala, juga siang) -> OFF (mati total) =====
const LMT=['AUTO','ON','OFF'];
function setLM(v){PLM=v;const b=$('kH');b.innerHTML='LAMPU<br>'+LMT[v];b.classList.toggle('on',v===1)}
$('kH').onpointerdown=e=>{if(EDIT)return;e.preventDefault();setLM((PLM+1)%3)};
addEventListener('keydown',e=>{if(e.key==='h'||e.key==='H')setLM((PLM+1)%3)});
function mirrors(hP){
  const x=mr.getContext('2d'),pr=renderer.getPixelRatio(),w=Math.round(W*pr),h=Math.round(SH*pr);
  if(mr.width!==w||mr.height!==h){mr.width=w;mr.height=h}
  x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);
  if(st==='menu')return;   // cermin langsung muncul di kamera HOOD/ROOF/BUMP (tanpa tombol)
  // tata letak: layar lebar -> tiga cermin sebaris di atas-tengah (di antara panel kiri dan speedometer); layar sempit -> di bawah HUD
  const rt=$('top').getBoundingClientRect(),rs=document.body.classList.contains('cpk')?{left:1e9,top:1e9,bottom:0}:$('spd').getBoundingClientRect(),rm=$('mm').getBoundingClientRect(),
    L0=rt.right+10,R0=Math.min(rs.left,rm.left)-10,AW=R0-L0,gp=8;
  const sk=(+opt.cam===4)?.62:(+opt.cam?1:.85);let cw,ch,sw,sh2,mxL,mxC,mxR,my;
  if(AW>=300){cw=Math.round(Math.min(AW*.42,300)*sk);ch=Math.round(cw*.4);sw=Math.round(Math.min(130,(AW-cw-2*gp)/2)*sk);sh2=Math.round(sw*.85);
    mxL=Math.round(L0+(AW-(cw+2*sw+2*gp))/2);mxC=mxL+sw+gp;mxR=mxC+cw+gp;my=Math.round(Math.min(rt.top,rs.top,rm.top))}
  else{let T=0;['top','spd','mm'].forEach(id=>{T=Math.max(T,$(id).getBoundingClientRect().bottom)});my=Math.round(T+6);
    cw=Math.round(Math.min(W*.5,290)*sk);ch=Math.round(cw*.2);sw=sh2=Math.round(Math.min(W*.2,86)*sk);mxL=6;mxC=Math.round((W-cw)/2);mxR=W-6-sw}
  const fx=Math.sin(pl.a),fz=-Math.cos(pl.a),rx=Math.cos(pl.a),rz=Math.sin(pl.a),by=.4+hP,
    M=[{x:mxC,y:my,w:cw,h:ch,fov:24,p:[pl.x-fx*2,by+8.6,pl.y-fz*2],d:[-fx,-fz]},
       {x:mxL,y:my,w:sw,h:sh2,fov:38,p:[pl.x-rx*7.6+fx*4,by+5.2,pl.y-rz*7.6+fz*4],d:[-fx-rx*.3,-fz-rz*.3]},
       {x:mxR,y:my,w:sw,h:sh2,fov:38,p:[pl.x+rx*7.6+fx*4,by+5.2,pl.y+rz*7.6+fz*4],d:[-fx+rx*.3,-fz+rz*.3]}];
  pcar.visible=false;renderer.setScissorTest(true);
  for(const m of (+opt.cam?M:[M[0]])){rc.fov=m.fov;rc.aspect=m.w/m.h;rc.updateProjectionMatrix();rc.position.set(m.p[0],m.p[1],m.p[2]);rc.lookAt(m.p[0]+m.d[0]*60,m.p[1]-1,m.p[2]+m.d[1]*60);
    renderer.setViewport(m.x,SH-m.y-m.h,m.w,m.h);renderer.setScissor(m.x,SH-m.y-m.h,m.w,m.h);{const hid=acars.filter(c=>c.visible&&camInside(c,rc.position));hid.forEach(c=>c.visible=false);renderer.render(scene,rc);hid.forEach(c=>c.visible=true)}
    x.setTransform(-1,0,0,1,(m.x+m.w)*pr,m.y*pr);x.drawImage(cv,m.x*pr,m.y*pr,m.w*pr,m.h*pr,0,0,m.w*pr,m.h*pr);   // dibalik = efek cermin
    x.setTransform(1,0,0,1,0,0);x.lineWidth=3;x.strokeStyle='#111';x.strokeRect(m.x*pr,m.y*pr,m.w*pr,m.h*pr)}
  renderer.setScissorTest(false);renderer.setViewport(0,0,W,SH);pcar.visible=true}
function toMenu(){document.querySelectorAll('#rad .rm').forEach(e=>e.remove());MPP=0;CAR.on=0;CAR.ses='';mpClose();closePit(1);paused=0;rt=null;retT=0;$('pz').style.display='none';st='menu';reset();$('cd').textContent='';$('ov').style.display='none';$('mn').style.display='flex';document.body.classList.add('inmenu');show('m0')}
// setir layar: geser kiri/kanan
{const w=$('wh');let sx=0,on=0;
  w.onpointerdown=e=>{e.preventDefault();try{w.setPointerCapture(e.pointerId)}catch(_){}on=1;sx=e.clientX};
  w.onpointermove=e=>{if(on){ip.A=Math.max(-1,Math.min(1,(e.clientX-sx)/60));w.style.transform='rotate('+ip.A*110+'deg)'}};
  const up=()=>{on=0;ip.A=0;w.style.transform='none'};w.onpointerup=w.onpointercancel=w.onlostpointercapture=up}
// ===== CAREER MODE (offline): Practice -> Qualifying -> Race di setiap map, map diacak & tidak diulang =====
const CMAPS=['monza','eifel','bay','alp','grand','lemans','sprint','daytona','hill1','hill2','mtn'],CKM={monza:5.8,eifel:8.8,bay:6.7,alp:7.3,grand:22,lemans:13.97,sprint:12,daytona:5.73,hill1:5,hill2:5,mtn:6},
 CDEF={f1:{n:'F1',ai:21,p:300,q:480,tm:0},wec:{n:'WEC',ai:62,p:600,q:600,tm:1},gt3:{n:'GT3',ai:99,p:600,q:600,tm:1},hyp:{n:'HYPERCAR',ai:18,p:600,q:600,tm:1}},
 CPT=[25,18,15,12,10,8,6,4,2,1],CST=['PRACTICE','QUALIFYING','RACE'],CKEEP=['cls','car','team','paint','tire','done','cur','stage','pts','log','gs','gp','laps','tod','sr'],
 mapN=id=>(MPMAPS.find(m=>m[0]===id)||[0,String(id).toUpperCase()])[1];
function carSave(){try{const o={};for(const k of CKEEP)o[k]=CAR[k];localStorage.setItem('prcCareer',JSON.stringify(o))}catch(_){}}
function carLoad(){try{const o=JSON.parse(localStorage.getItem('prcCareer')||'null');return o&&CDEF[o.cls]?o:null}catch(_){return null}}
{const o=carLoad();if(o)Object.assign(CAR,o)}
function carNew(){CAR.pick=0;Object.assign(CAR,{cls:opt.cls,car:opt.car,team:opt.team|0,paint:opt.paint,tire:+opt.tire,done:[],cur:null,stage:0,pts:0,log:[],gs:-1,gp:0,sr:{}});carNext()}
function carNext(){const rest=CMAPS.filter(m=>!CAR.done.includes(m));CAR.stage=0;CAR.gs=-1;CAR.gp=0;CAR.sr={};
  if(!rest.length){CAR.cur=null;carSave();show('crS');return}
  CAR.cur=rest[Math.floor(Math.random()*rest.length)];
  const km=CKM[CAR.cur]||6;let l=30+Math.floor(Math.random()*21);if(km>8)l=Math.max(10,Math.round(l*7/km));   // trek sangat panjang: jumlah lap diskalakan agar balapan tetap masuk akal
  CAR.laps=l;CAR.tod=(12+Math.random()*2)/24;carSave();carGoMap()}
function carGoMap(){if(CAR.cur&&CAR.cur!==MID){opt.map=CAR.cur;opt.resume='crS';sv();location.reload();return}show('crS')}
function carTod(){const s=CAR.ses;return s==='p'?(8.5+Math.random())/24:s==='q'?(10.5+Math.random()*.5)/24:CAR.tod}
function carBegin(){const d=CDEF[CAR.cls],s=CAR.stage;
  Object.assign(opt,{cls:CAR.cls,mode:'car',car:CAR.car,team:CAR.team|0,paint:CAR.paint,tire:CAR.tire,endu:0});
  CAR.dn=0;CAR.on=1;CAR.ses='pqr'[s];CAR.t=0;CAR.dur=s===0?d.p:s===1?d.q:0;CAR.pb=0;CAR.nai=d.ai;CAR.tm=d.tm;sv();applyCar();begin()}
function carHud(){const s=CAR.ses;return '<br><b style="color:#ffd54a">'+(CST['pqr'.indexOf(s)]||'')+'</b>'+(s&&s!=='r'?' ⏱ '+fmtT(CAR.dur-CAR.t):'')+(s==='q'&&CAR.pb?'<br>Waktu terbaikmu '+fmt(CAR.pb):'')}
function carStep(dt){if(!CAR.on||st!=='race')return;CAR.t+=dt;
  for(const c of ai){if(c.net)continue;const L=Math.floor(c.p/N);if(c.cl===undefined)c.cl=L;
    if(L>c.cl){if(c.cl>=0){const t=CAR.t-c.clt;if(t>20&&(!c.qb||t<c.qb))c.qb=t}c.cl=L;c.clt=CAR.t}}
  if(CAR.ses!=='r'&&CAR.t>=CAR.dur)carEnd()}
// peringkat pemain di kelasnya: waktu AI yang terukur + sisa lawan yang tidak ikut sesi disintesis dari sebaran waktu AI
function carRank(){const pk=KD(opt.car),wc=CAR.cls==='wec',nH=21,F=wc?(pk===1?(pl.lp?14:nH):Math.max(8,CAR.nai+1-nH-14)):CAR.nai+1,R=Math.max(0,F-1);
  if(!CAR.pb)return R+1;
  const same=ai.filter(c=>!wc||(c.lp?5:c.k)===(pl.lp?5:pk)),real=same.filter(c=>c.qb).map(c=>c.qb);let n=0;
  for(const t of real)if(t<CAR.pb)n++;
  const pool=real.length?real:[CAR.pb*1.01];
  for(let i=0,m=Math.max(0,R-same.length);i<m;i++){const t=pool[Math.floor(Math.random()*pool.length)]*(1+(Math.random()-.5)*.012);if(t<CAR.pb)n++}
  return Math.min(R,n)+1}
function carQ(){const rk=carRank(),pk=KD(opt.car);CAR.gp=rk;CAR.sr.q=[CAR.pb,rk];CAR.gs=CAR.cls==='wec'?(pk!==1?35+rk-1:pl.lp?21+rk-1:rk-1):rk-1;return rk}
// retired / DNF: sesi itu langsung berakhir -> practice ke qualifying, qualifying ke race (start dari posisi hasil waktu, kalau tanpa waktu = paling belakang), race ke map berikutnya
function carDnf(){if(!CAR.on||CAR.dn||st==='done')return;CAR.dn=1;const s=CAR.ses;
  setTimeout(()=>{if(!CAR.on)return;
    if(s==='p'){CAR.stage=1;carSave();carBegin()}
    else if(s==='q'){carQ();CAR.stage=2;carSave();carBegin()}
    else{if(!CAR.done.includes(CAR.cur)){CAR.log.push({m:CAR.cur,q:CAR.gp,r:0,p:0});CAR.done.push(CAR.cur);carSave()}toMenu();carNext()}},0)}
function carEnd(){if(st==='done')return;const s=CAR.ses;if(s==='p'){CAR.stage=1;carSave();carBegin();return}   // practice hanya latihan bebas: waktu habis -> langsung qualifying
  st='done';pl.fin=1;const rk=carQ();
  carSave();
  setTimeout(()=>{$('card').innerHTML='<h1>'+CST[CAR.stage]+' selesai</h1><p>Lap tercepat '+(CAR.pb?fmt(CAR.pb):'tidak ada')+'<br>Posisi start dari waktu terbaik: <b>P'+rk+'</b></p><button id="crP">Lanjut</button> <button id="mnu">Menu utama</button>';$('ov').style.display='flex'},800)}
function carRaceRes(r){if(CAR.done.includes(CAR.cur))return;const p=CPT[r-1]||0;CAR.pts+=p;CAR.log.push({m:CAR.cur,q:CAR.gp,r,p});CAR.done.push(CAR.cur);carSave()}
function carHub(){if(!CAR.cls||!CDEF[CAR.cls])return;
  if(CAR.cur&&CAR.done.includes(CAR.cur)){carNext();return}
  const d=CDEF[CAR.cls],n=CAR.done.length,T=CMAPS.length,sr=CAR.sr||{},s=CAR.stage;
  $('crT').textContent='CAREER · '+d.n;
  let l=CAR.log.map(x=>'🏁 '+mapN(x.m)+' — Q P'+(x.q||'-')+' · Race '+(x.r?'P'+x.r:'DNF')+' · +'+x.p).join('<br>');$('crL').innerHTML=l?'<b>Hasil musim</b><br>'+l:'';
  if(!CAR.cur){$('crI').innerHTML='🏆 <b>Career selesai!</b><br>Semua '+T+' map sudah dibalap.<br>Total poin: <b>'+CAR.pts+'</b>';$('crGo').hidden=1;return}
  const rs=s===2?(d.tm?'24 menit':CAR.laps+' lap'):fmtT(s?d.q:d.p);
  $('crI').innerHTML='Mobil: <b>'+esc(veh(CAR.car).n)+'</b> · '+esc(teamsOf(CAR.car)[CAR.team|0]?teamsOf(CAR.car)[CAR.team|0].n:'')+'<br>Map: <b>'+mapN(CAR.cur)+'</b> ('+(n+1)+'/'+T+') · Poin: <b>'+CAR.pts+'</b><br>'+
    CST.map((x,i)=>(i<s?'✅ ':i===s?'▶ ':'⬜ ')+x+(sr['pqr'[i]]&&sr['pqr'[i]][0]?' — '+fmt(sr['pqr'[i]][0])+' (P'+sr['pqr'[i]][1]+')':'')).join('<br>')+
    (s===2?'<br>Start dari P'+(CAR.gp||'?')+' · jam balap '+String(Math.floor(CAR.tod*24)).padStart(2,'0')+':'+String(Math.floor((CAR.tod*24%1)*60)).padStart(2,'0'):'');
  $('crGo').hidden=0;$('crGo').textContent='MULAI '+CST[s]+' ('+rs+')'+(s===0?' · latihan bebas':s===1?' · kejar waktu tercepat':'')}
function carUi(){const c=CAR.pick;$('bgo').textContent=c?'MULAI CAREER':'START RACE';
  if(c){$('bk').dataset.go='crC';['lpL','lp','npL','np'].forEach(i=>$(i).hidden=1);$('enI').hidden=1;$('ct').textContent='Career '+CDEF[opt.cls].n+' · pilih mobil & warna'}
  const b=$('carS').querySelector('[data-go=mpS]');if(b)b.hidden=!MP.ctx}
function carPickUi(){const o=carLoad();$('crCont').hidden=!o;if(o)$('crCont').textContent='▶ LANJUTKAN · '+CDEF[o.cls].n+' · '+o.done.length+'/'+CMAPS.length+' map · '+o.pts+' poin'}
document.querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>{if(carLoad()&&!confirm('Career tersimpan akan diganti dengan career baru. Lanjut?'))return;const c=b.dataset.cc,L=CLK[c];opt.cls=c;opt.mode='car';opt.endu=0;if(!L.includes(opt.car))opt.car=L[0];sv();CAR.pick=1;show('carS')});
$('crB').onclick=()=>show('crC');
$('crCont').onclick=()=>{const o=carLoad();if(!o)return;Object.assign(CAR,o);opt.cls=CAR.cls;opt.mode='car';opt.car=CAR.car;opt.team=CAR.team|0;opt.paint=CAR.paint;opt.tire=CAR.tire;sv();applyCar();if(CAR.cur)carGoMap();else show('crS')};
$('crGo').onclick=carBegin;
$('crQ').onclick=()=>show('offS');
$('crR').onclick=()=>{if(!confirm('Hapus career ini dan mulai dari awal?'))return;try{localStorage.removeItem('prcCareer')}catch(_){}CAR.cls='';CAR.cur=null;CAR.done=[];show('crC')};
// ===== MULTIPLAYER: sambung ulang otomatis, library cadangan, heartbeat =====
function needPeer(f){if(typeof Peer!=='undefined')return f();if(window.mpLoadPeer)mpLoadPeer();let n=0;const t=setInterval(()=>{if(typeof Peer!=='undefined'){clearInterval(t);mpMsg('');f()}else if(++n>40){clearInterval(t);mpMsg('⚠ Library multiplayer gagal dimuat. Cek internet lalu muat ulang halaman.')}},250)}
function mpRejoin(){if(MP.host||MP.on||(MP.rj||0)>=12)return;MP.rj=(MP.rj||0)+1;MP.rxT=0;$('mpGS').textContent='Menyambung ulang… ('+MP.rj+'/12)';clearTimeout(MP.rt);MP.rt=setTimeout(()=>{if(!MP.host&&!MP.on&&MP.rk)mpJoin(MP.rk,0)},2500)}
function mpJoin(k,rd){rd=rd||0;MP.rk=k;const gs=$('mpGS'),old=MP.pk;MP.dc=null;MP.cfgOk=0;MP.pk=null;try{old&&old.destroy()}catch(_){}
  const pk=MP.pk=new Peer(undefined,PCFG);let ok=0,att=0,tm=0;
  const retry=why=>{if(MP.pk!==pk||ok)return;clearTimeout(tm);if(rd<4){gs.textContent=why+' — mencoba ulang ('+(rd+1)+'/4)…';setTimeout(()=>{if(MP.pk===pk&&!ok)mpJoin(k,rd+1)},1200+rd*900)}else gs.textContent='⚠ Gagal tersambung. Pastikan kode benar & host sudah membuat lobby; coba ganti jaringan (Wi-Fi ⇄ data seluler).'};
  const conn=()=>{if(MP.pk!==pk||ok)return;let c;try{c=MP.dc=pk.connect('polyrace-'+k,{reliable:false})}catch(_){return retry('Gagal membuka koneksi')}mpWire(c,null);
    c.on('open',()=>{ok=1;MP.rj=0;MP.rxT=performance.now();clearTimeout(tm);mpTx({t:'hi',n:mpNm()});gs.textContent='✅ Terhubung, menunggu pengaturan host…';clearInterval(MP.hiT);
      MP.hiT=setInterval(()=>{if(MP.host||MP.cfgOk||MP.on||!MP.dc||!MP.dc.open||MP.pk!==pk){clearInterval(MP.hiT);return}mpTx({t:'hi',n:mpNm()})},3000)});   // kirim ulang salam sampai host membalas
    clearTimeout(tm);tm=setTimeout(()=>{if(ok||MP.pk!==pk)return;try{c.close()}catch(_){}if(att++<2)conn();else retry('Koneksi belum terbentuk')},10000)};
  pk.on('open',conn);
  pk.on('disconnected',()=>{if(MP.pk===pk&&!pk.destroyed)try{pk.reconnect()}catch(_){}});
  pk.on('error',e=>{if(MP.pk!==pk||ok)return;
    if(e.type==='peer-unavailable'){if(att++<8){gs.textContent='Room '+k+' belum ditemukan, menunggu host… ('+att+')';clearTimeout(tm);tm=setTimeout(conn,2000)}else gs.textContent='⚠ Room '+k+' tidak ditemukan. Cek kode / tunggu host membuat lobby.';return}
    retry('Gangguan jaringan ('+e.type+')')});
  setTimeout(()=>{if(MP.pk===pk&&!pk.open&&!ok&&!pk.destroyed)retry('Server perantara lambat')},12000)}
setInterval(()=>{if(!MP.pk)return;const now=performance.now();
  if(MP.host&&MP.pk.disconnected&&!MP.pk.destroyed)try{MP.pk.reconnect()}catch(_){}
  if(!MP.on)mpTx({t:'pg'});
  if(MP.host){for(const p of MP.peers)if(!p.gone&&p.dc&&p.dc.open&&p.last&&now-p.last>16000){try{p.dc.close()}catch(_){}mpLeft(p)}}
  else if(!MP.on&&MP.rxT&&now-MP.rxT>16000)mpRejoin()},3000);
const hh24=h=>String(h===undefined||h===null?15:+h).padStart(2,'0')+':00';
function startTod(){const h=MP.on?MP.eh:opt.eh,x=(h===undefined||h===null||h===''?15.5:+h)/24-3.2/1440;return((x%1)+1)%1}   // jam mulai balapan 24 menit
function cfg(){const cr=CAR.on&&!MP.on&&CAR.ses,e24=!CAR.on&&+(MP.on?MP.e24:opt.e24)>0,w24=!MP.on&&opt.endu&&MID==='lemans'&&opt.cls==='wec';ENDU.on=(!MP.on&&(w24||cr&&CAR.ses==='r'&&CAR.tm)||e24)?1:0;if(!ENDU.on&&!cr)opt.endu=0;FLAPS=ENDU.on?7:20;LAPS=ENDU.on?99:Math.max(1,Math.min(99,+opt.laps||3));NAI=(ENDU.on&&!e24||w24)?61:Math.max(0,Math.min(NMAX,opt.nai===undefined?22:+opt.nai));if(cr){ENDU.lt=Math.max(40,230*(CKM[MID]||6)/13.6);NAI=CAR.ses==='r'?CAR.nai:Math.min(CAR.nai,20);LAPS=ENDU.on?99:CAR.ses==='r'?CAR.laps:9999}else ENDU.lt=w24?230:Math.max(40,230*(CKM[MID]||(MODD&&MODD.km)||6)/13.6);ENDU.lt*=MSC;if(MP.on)NAI=Math.max(1,MP.roster.length-1)}
applyLay();cfg();reset();applyCar();mark();$('kC').textContent=CN[+opt.cam||0];show(opt.resume?(opt.resume===1?'carS':opt.resume):'m0');if(opt.resume){opt.resume=0;sv()}
// ===== SUARA MESIN + TRANSMISI dari rekaman asli (chase & cockpit) =====
// Mesin: loop hasil potong dari video (pitch sudah diratakan), 3 band RPM x (gas / lepas gas), di-crossfade & di-pitch sesuai RPM game.
// Transmisi: klik/blip pindah gigi (upshift & downshift) diputar tiap pemain ganti gigi + torque-cut kecil. Moto (belum ada rekaman) tetap sintesis.
let AC=null,MG=null,NB=null,ptb=0,er=1200,pgr=0,sdr=1;const VO=[],SB={},NOV={k:-1,rd:0,kill(){},set(){},pop(){}};
const CURVE=Float32Array.from({length:256},(_,i)=>Math.tanh((i/128-1)*2.2));
function mkVoice(pl_){
  const o=[0,1,2].map(()=>AC.createOscillator()),gs=[.5,.22,.35],lp=AC.createBiquadFilter(),ws=AC.createWaveShaper(),vg=AC.createGain(),
    pn=AC.createStereoPanner?AC.createStereoPanner():null,ns=AC.createBufferSource(),bp=AC.createBiquadFilter(),ng=AC.createGain();
  ['sawtooth','square','sawtooth'].forEach((t,i)=>{o[i].type=t;const g=AC.createGain();g.gain.value=gs[i];o[i].connect(g);g.connect(lp);o[i].start()});
  lp.type='lowpass';lp.Q.value=2;ws.curve=CURVE;lp.connect(ws);ws.connect(vg);
  ns.buffer=NB;ns.loop=true;bp.type='bandpass';bp.Q.value=.8;ns.connect(bp);bp.connect(ng);ng.connect(vg);ns.start();
  let wo,wg,to,tg,pv=0;
  if(pl_){wo=AC.createOscillator();wg=AC.createGain();wo.connect(wg);wg.connect(vg);wo.start();
          to=AC.createOscillator();tg=AC.createGain();to.connect(tg);tg.connect(vg);to.start()}
  vg.gain.value=0;if(pn){vg.connect(pn);pn.connect(MG)}else vg.connect(MG);
  return{kill(){try{o.forEach(x=>x.stop());ns.stop();if(wo){wo.stop();to.stop()}vg.disconnect()}catch(e){}},pop(){pv=.7},set(r,l,v,p,sp,cut){
    const t=AC.currentTime,f=r/60*3;
    o[0].frequency.setTargetAtTime(f,t,.03);o[1].frequency.setTargetAtTime(f*2,t,.03);o[2].frequency.setTargetAtTime(f*.5,t,.03);
    lp.frequency.setTargetAtTime(400+r*.35+l*900,t,.05);bp.frequency.setTargetAtTime(900+r*.25,t,.05);
    pv*=.9;ng.gain.setTargetAtTime(l*.35+.05+pv,t,.04);
    vg.gain.setTargetAtTime(v*(cut?.3:1),t,.03);if(pn)pn.pan.setTargetAtTime(p,t,.1);
    if(wo){wo.frequency.setTargetAtTime(500+sp*14,t,.08);wg.gain.setTargetAtTime(.05+.07*(1-l)*Math.min(1,sp/60),t,.1);
      to.frequency.setTargetAtTime(2200+l*1800+r*.1,t,.1);tg.gain.setTargetAtTime(l*.035*Math.min(1,r/5000),t,.1)}}}}

const clp=(x,a,b)=>x<a?a:x>b?b:x;
function b2a(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer}
const dec=s=>new Promise((ok,no)=>{try{const p=AC.decodeAudioData(b2a(s),ok,no);if(p&&p.catch)p.catch(no)}catch(e){no(e)}});
function loadEng(){
  Object.keys(SND).forEach(k=>{const P=SND[k];
    Promise.all(['ch','ck'].map(cm=>{const C=P[cm],all=[].concat(C.on.map(x=>x.d),C.off.map(x=>x.d),C.up,C.dn);
      return Promise.all(all.map(dec)).then(bs=>{let i=0;const take=()=>bs[i++];
        return{g:C.g,on:C.on.map(x=>({f:x.f,b:take()})),off:C.off.map(x=>({f:x.f,b:take()})),up:C.up.map(take),dn:C.dn.map(take)}})
    })).then(r=>{SB[k]={fLo:P.fLo,fHi:P.fHi,ch:r[0],ck:r[1]}}).catch(()=>{})})}
// bobot crossfade antar band (L terurut naik menurut f)
function bandW(L,ft){const n=L.length,w=new Array(n).fill(0);if(!n)return w;
  if(n===1||ft<=L[0].f){w[0]=1;return w}if(ft>=L[n-1].f){w[n-1]=1;return w}
  for(let i=0;i<n-1;i++)if(ft<=L[i+1].f){const a=L[i].f,b=L[i+1].f,u=b>a?Math.log(ft/a)/Math.log(b/a):0;w[i]=Math.cos(u*1.5708);w[i+1]=Math.sin(u*1.5708);break}
  return w}
function mkSV(k,pp){   // pp = suara pemain (punya kamera cockpit + loop lepas gas + suara shift)
  const P=SB[k],cams=pp?['ch','ck']:['ch'],pn=AC.createStereoPanner?AC.createStereoPanner():null,vg=AC.createGain();
  vg.gain.value=0;if(pn){vg.connect(pn);pn.connect(MG)}else vg.connect(MG);
  const mk=(b,dst)=>{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(dst);s.start(0,Math.random()*b.duration);return{s,g}};
  const G={};cams.forEach(cm=>{const C=P[cm],cg=AC.createGain();cg.gain.value=cm==='ch'?1:0;cg.connect(vg);
    G[cm]={cg,g:C.g,on:C.on.map(x=>Object.assign({f:x.f},mk(x.b,cg))),off:pp?C.off.map(x=>Object.assign({f:x.f},mk(x.b,cg))):[]}});
  let pv=0,si=0;
  return{kill(){try{cams.forEach(cm=>{G[cm].on.concat(G[cm].off).forEach(x=>x.s.stop())});vg.disconnect()}catch(e){}},pop(){pv=.7},
    shift(up,ck){try{const C=P[ck?'ck':'ch'],L=up?C.up:C.dn;if(!L.length)return;const s=AC.createBufferSource(),g=AC.createGain();
      s.buffer=L[(si++)%L.length];s.playbackRate.value=.97+Math.random()*.06;g.gain.value=.55*(ck?C.g:1);s.connect(g);g.connect(MG)}catch(e){}},
    set(r,l,v,p,sp,cut,ck,sh){const t=AC.currentTime,ft=Math.max(P.fLo*.55,P.fLo+(r-1100)/6417*(P.fHi-P.fLo)),a=pp?Math.min(1,l*1.3):1,gOn=Math.sqrt(a),gOff=Math.sqrt(1-a);
      cams.forEach(cm=>{const c=G[cm],wOn=bandW(c.on,ft),wOff=bandW(c.off,ft);
        c.on.forEach((x,i)=>{x.s.playbackRate.setTargetAtTime(clp(ft/x.f,.4,2.6),t,.04);x.g.gain.setTargetAtTime(wOn[i]*(c.off.length?gOn:1),t,.04)});
        c.off.forEach((x,i)=>{x.s.playbackRate.setTargetAtTime(clp(ft/x.f,.4,2.6),t,.04);x.g.gain.setTargetAtTime(wOff[i]*gOff,t,.04)});
        c.cg.gain.setTargetAtTime(pp?(cm==='ck'?(ck?c.g:0):(ck?0:1)):1,t,.07)});
      pv*=.9;vg.gain.setTargetAtTime(v*3.6*(cut?.45:1)*(sh?.5:1)*(1+pv*.3),t,.03);if(pn)pn.pan.setTargetAtTime(p,t,.1)}}}
// slot VO[i]: pastikan suaranya sesuai kelas mobil (sampel jika ada rekamannya, selain itu sintesis)
function ensureV(i,k){const V=VO[i],rd=SB[k]?1:0;if(V&&V.k===k&&V.rd===rd)return V;if(V&&V.kill)V.kill();
  let N;try{N=rd?mkSV(k,i===0):mkVoice(i===0)}catch(e){N=NOV}N.k=k;N.rd=rd;return VO[i]=N}
function initAudio(){
  try{
    if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;AC=new A();MG=AC.createGain();MG.gain.value=0;
      const cmp=AC.createDynamicsCompressor();MG.connect(cmp);cmp.connect(AC.destination);
      NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      for(let i=0;i<4;i++)VO.push(NOV);loadEng()}   // 1 mesin pemain + 3 mesin AI terdekat
    if(AC.state==='suspended')AC.resume();
  }catch(e){}
}
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,initAudio));
document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume()});
function audio(dt){
  if(!AC||!VO.length)return;
  const on=!paused&&(st==='count'||st==='race'||st==='done'),t=AC.currentTime;
  MG.gain.setTargetAtTime(on?.7*(opt.fx===undefined?1:opt.fx):0,t,.1);if(!on)return;
  const ck=(+opt.cam||0)===4,sp=Math.hypot(pl.vx,pl.vy),tgt=1100+Math.min(1.25,pl.rpm)*6900*(pl.sht>0?(sdr>0?.84:1.07):1)+pl.th*(sp<5?1800:300);
  er+=(tgt-er)*Math.min(1,dt*9);
  const V0=ensureV(0,pl.k||0);
  if(ptb>.6&&pl.th<.3&&pl.rpm>.5)V0.pop();ptb=pl.th;
  if(pl.g!==pgr){if(V0.shift&&pl.sht>0&&Math.abs(pl.g-pgr)===1)V0.shift(pl.g>pgr,ck);sdr=pl.g>pgr?1:-1;pgr=pl.g}   // suara transmisi saat ganti gigi
  V0.set(er,pl.th,.26,0,sp,pl.rpm>=1&&pl.th>.5&&pl.sht<=0&&(Math.floor(t*16)&1),ck,pl.sht>0);
  const L=ai.map(c=>{const dx=c.x-pl.x,dy=c.y-pl.y;return[dx*dx+dy*dy,c,dx,dy]}).sort((a,b)=>a[0]-b[0]).slice(0,3);
  for(let i=0;i<3;i++){const e=L[i];
    if(!e){VO[i+1].set(1200,0,0,0,0,0,0,0);continue}
    const d=Math.sqrt(e[0]),c=e[1],V=ensureV(i+1,c.k||0),G=(GMs[c.k||0]||GMX),rp=1100+Math.min(1.2,c.v/(G[c.g]||1))*6900,vol=Math.max(0,1-d/500)**2*.14,
      side=(e[2]*Math.cos(ca)+e[3]*Math.sin(ca))/Math.max(d,1);
    V.set(rp,.6,vol,Math.max(-1,Math.min(1,side)),0,0,0,0)}
}

let last=0;
const SKN=new THREE.Color(0x050914),SKD=new THREE.Color(0x9ccdf2),SKS=new THREE.Color(0xf09050),_c=new THREE.Color(),GRB=new THREE.Color(0x2f7a2c),
  STR=(()=>{const p=[];for(let i=0;i<500;i++){const a=Math.random()*6.283,e=Math.acos(Math.random()*.95),r=2400;p.push(Math.sin(e)*Math.cos(a)*r,Math.cos(e)*r,Math.sin(e)*Math.sin(a)*r)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const o=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));o.frustumCulled=false;scene.add(o);return o})();
// siklus siang-malam: 24 menit nyata = 24 jam di game (1 menit = 1 jam)
function dayNight(dt){
  if((opt.dn===0||opt.dn==='0')&&!(ENDU.on&&+(MP.on?MP.e24:opt.e24)>0))tod=ENDU.on?15.5/24:.5;else tod=(tod+dt/1440)%1;
  const a=2*Math.PI*(tod-.25),e=Math.sin(a),D=Math.max(0,Math.min(1,(e+.12)/.42)),Ds=D*D*(3-2*D),tw=Math.max(0,1-Math.abs(e)/.3)*.65;NL=1-Ds;
  _c.copy(SKN).lerp(SKD,Ds);if(tw>0)_c.lerp(SKS,tw*.6);{const rr=Math.min(1,WX.R*.8);_c.lerp(_g2.copy(RGY).multiplyScalar(.2+.8*Ds),rr*.75);scene.background.copy(_c);scene.fog.color.copy(_c);scene.fog.near=260-150*rr;scene.fog.far=1500-500*NL-650*rr}
  HEMI.intensity=.2+.75*Ds;HEMI.color.setRGB(.55+.45*Ds,.62+.38*Ds,1);dl.intensity=.07+.53*Ds;dl.color.setRGB(.6+.4*Ds,.7+.3*Ds,1);dl.position.set(Math.cos(a)*300,Math.max(60,400*e+60),100);
  const r=Math.min(1,(.15+.85*Ds)*(1+tw*.15)),g=Math.min(1,(.18+.82*Ds)*(1-tw*.1)),b=Math.min(1,(.32+.68*Ds)*(1-tw*.25));
  TM.forEach(m=>m.color.setRGB(r,g,b));GRM.color.setRGB(GRB.r*r,GRB.g*g,GRB.b*b);
  POOLM.opacity=.5*Math.min(1,LV()*1.3);lightStep();STR.material.opacity=Math.max(0,NL-.4)*1.6;if(GFX)GFX.sky(a,dt);wxVis(dt)}
const RGY=new THREE.Color(0x626b76),_g2=new THREE.Color(),RC=1100,RB=240,RP=new Float32Array(RC*6),RD=[],RG=new THREE.BufferGeometry();
for(let i=0;i<RC;i++)RD.push([(Math.random()-.5)*RB*2,Math.random()*160,(Math.random()-.5)*RB*2]);
RG.setAttribute('position',new THREE.BufferAttribute(RP,3));
const RM=new THREE.LineBasicMaterial({color:0xc8d8ea,transparent:true,opacity:0,fog:false,depthWrite:false}),RL=new THREE.LineSegments(RG,RM);RL.frustumCulled=false;RL.visible=false;scene.add(RL);
// ===== KABUT & PETIR =====
const _wg=new THREE.Color(),_wf=new THREE.Color(0xffffff),LTN={t:6,f:0,f2:0,b:null,bt:0,th:[]};
function thunderSnd(v){try{if(!AC||!NB||!MG||String(opt.snd)==='0')return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=NB;s.loop=true;f.type='lowpass';f.frequency.setValueAtTime(420,t);f.frequency.exponentialRampToValueAtTime(60,t+2.6);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.05,.9*v),t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+3);s.connect(f);f.connect(g);g.connect(MG);s.start(t);s.stop(t+3.1)}catch(_){}}
function lightning(){const a=Math.random()*6.283,d=350+Math.random()*900,pts=[],top=cam.position.y+320,bot=cam.position.y-30;let x=cam.position.x+Math.cos(a)*d,z=cam.position.z+Math.sin(a)*d;
  for(let i=0;i<=9;i++){pts.push(new THREE.Vector3(x,top+(bot-top)*i/9,z));x+=(Math.random()-.5)*45;z+=(Math.random()-.5)*45}
  if(LTN.b){scene.remove(LTN.b);LTN.b.geometry.dispose()}
  const m=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xe6eeff,fog:false,transparent:true,opacity:1}));m.frustumCulled=false;scene.add(m);LTN.b=m;LTN.bt=.28;LTN.f=1;LTN.f2=.14;LTN.th.push({t:d/340,v:Math.max(.25,1-d/1300)})}
function wxFx(dt){const F=WX.F||0;
  if(F>.01){const u=pcar.userData,lit=!!(u&&lOn(u)&&!u.hlx),k=F*(lit?.66:.86);_wg.setRGB(.74,.77,.8).multiplyScalar(.2+.8*(1-NL));const G=Math.min(1,F*1.7);scene.fog.color.lerp(_wg,Math.min(1,F*1.1));scene.background.copy(scene.fog.color);
    scene.fog.near=Math.max(2,scene.fog.near*(1-.985*G));scene.fog.far=Math.max(lit?135:85,scene.fog.far*(1-.95*G*(lit?.8:1)))}   // kabut: tanpa lampu depan jarak pandang sangat pendek
  const storm=WX.S&&WX.R>.5&&(st==='race'||st==='count');
  if(storm){LTN.t-=dt;if(LTN.t<=0){LTN.t=3+Math.random()*9;lightning()}}
  if(LTN.b){LTN.bt-=dt;LTN.b.material.opacity=Math.max(0,LTN.bt/.28);if(LTN.bt<=0){scene.remove(LTN.b);LTN.b.geometry.dispose();LTN.b=null}}
  if(LTN.f2>0){LTN.f2-=dt;if(LTN.f2<=0)LTN.f=.85}
  if(LTN.f>.01){const f=LTN.f;scene.background.lerp(_wf,Math.min(1,f*.75));scene.fog.color.lerp(_wf,Math.min(1,f*.75));HEMI.intensity+=f*1.1;LTN.f=Math.max(0,f-dt*4.5)}
  for(let i=LTN.th.length-1;i>=0;i--){const h=LTN.th[i];h.t-=dt;if(h.t<=0){thunderSnd(h.v);LTN.th.splice(i,1)}}}
function wxVis(dt){wxFx(dt);const R=WX.R,rr=Math.min(1,R*.8),dk=1-.28*WX.wt;
  HEMI.intensity*=1-.3*rr;dl.intensity*=1-.5*rr;TM.forEach(m=>m.color.multiplyScalar(dk));GRM.color.multiplyScalar(1-.18*rr);STR.material.opacity*=1-Math.min(1,R*1.5);
  RL.visible=R>.04;if(!RL.visible)return;
  RM.opacity=.15+.4*R;const n=Math.floor(250+850*R),L=RB*2,cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,fl=(150+60*R)*dt,len=5+4*R;RG.setDrawRange(0,n*2);
  for(let i=0;i<n;i++){const d=RD[i];d[1]-=fl;if(d[1]<0)d[1]+=160;
    const x=cx+(((d[0]-cx+RB)%L+L)%L-RB),z=cz+(((d[2]-cz+RB)%L+L)%L-RB),y=cy-25+d[1],j=i*6;
    RP[j]=x;RP[j+1]=y;RP[j+2]=z;RP[j+3]=x+.6;RP[j+4]=y+len;RP[j+5]=z}
  RG.attributes.position.needsUpdate=true}
// ===== GRAFIK: poly / low / medium / high =====
// poly   = gaya low-poly asli (paling ringan)
// low    = + bayangan dinamis mengikuti matahari/bulan, matahari & bulan di langit
// medium = + langit gradasi per jam, awan, terbit/terbenam, pantulan langit di bodi mobil, bayangan siluet asli
// high   = + bloom, pantulan lebih tajam (kilau matahari/bulan), lens flare matahari, cahaya bulan
GFX=(()=>{
const V3=THREE.Vector3,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const LV=()=>({poly:0,low:1,med:2,high:3}[opt.gfx]||0);
let lvl=-1,ver=0,bloomFail=false;
const S={sun:new V3(0,1,0),moon:new V3(0,-1,0),es:1,em:-1,ld:new V3(0,1,0),ls:.4,hz:new THREE.Color(0xbfe0f7),zn:new THREE.Color(0x3d8ce0),B:1,W:0,NL:0,rr:0},SC=new THREE.Color(1,.97,.85);
// ---------- tekstur ----------
const mkTex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return new THREE.CanvasTexture(c)};
const glow=st=>mkTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,0,64,64,64);st.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,w,h)});
const sunTex=glow([[0,'rgba(255,255,255,1)'],[.5,'rgba(255,255,255,1)'],[.62,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]),
  haloTex=glow([[0,'rgba(255,255,255,.9)'],[.15,'rgba(255,255,255,.35)'],[.5,'rgba(255,255,255,.08)'],[1,'rgba(255,255,255,0)']]),
  moonTex=mkTex(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fffbe8');g.addColorStop(.6,'#f1ead0');g.addColorStop(.68,'rgba(240,234,208,.6)');g.addColorStop(1,'rgba(240,234,208,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
    x.fillStyle='rgba(150,150,140,.35)';[[50,52,9],[78,46,6],[70,76,11],[46,80,5],[84,66,4]].forEach(c=>{x.beginPath();x.arc(c[0],c[1],c[2],0,6.283);x.fill()})}),
  cloudTex=mkTex(256,128,x=>{for(let i=0;i<14;i++){const cx=40+Math.random()*176,cy=50+Math.random()*34,r=26+Math.random()*30,g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,6.283);x.fill()}});
const spr=(tex,add)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));s.visible=false;s.renderOrder=-5;scene.add(s);return s};
const sunD=spr(sunTex),sunH=spr(haloTex,1),moonD=spr(moonTex),moonH=spr(haloTex,1);
// ---------- kubah langit (gradasi) ----------
const skyU={hz:{value:new THREE.Color()},zn:{value:new THREE.Color()},sd:{value:new V3(0,1,0)},sc:{value:new THREE.Color()},k:{value:0}};
const SKY=new THREE.Mesh(new THREE.SphereGeometry(2800,24,12),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 hz,zn,sd,sc;uniform float k;varying vec3 vP;void main(){vec3 d=normalize(vP);float t=pow(clamp(d.y*1.25+.04,0.,1.),.55);vec3 c=mix(hz,zn,t);float s=max(dot(d,sd),0.);c+=sc*(pow(s,6.)*.2+pow(s,40.)*.4)*k*(1.-t*.55);c=mix(c,hz,1.-smoothstep(-.25,0.,d.y));gl_FragColor=vec4(c,1.);}'}));
SKY.renderOrder=-100;SKY.frustumCulled=false;SKY.visible=false;scene.add(SKY);
// ---------- awan ----------
const CLD=[];for(let i=0;i<34;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false}));s.renderOrder=-4;s.visible=false;scene.add(s);
  CLD.push({s,a:Math.random()*6.283,r:700+Math.random()*1700,y:420+Math.random()*520,w:900+Math.random()*900,sp:.4+Math.random()*.6})}
// ---------- palet langit per jam (jam game; 1 menit nyata = 1 jam) ----------
// [jam, warna horizon, warna zenit, terang, hangat, tingkat malam]
const K=[[0,0x0b1430,0x02040c,.05,0,1],[4.5,0x0b1430,0x02040c,.05,0,1],[5,0x25376b,0x0a1233,.16,0,.9],[5.7,0x4a4a82,0x101a40,.22,.15,.8],[6,0xf2884a,0x3b5fa5,.45,.75,.55],[8,0xc9dcee,0x4a8fd8,.9,.25,.06],
  [9,0xbfe0f7,0x3d8ce0,1,0,0],[16,0xbfe0f7,0x3d8ce0,1,0,0],[16.18,0xe8b98a,0x4a84cc,.92,.35,.05],[17.96,0xf0803f,0x3a4c8c,.5,.85,.5],[17.99,0x8a4a46,0x141d44,.32,.45,.8],
  [18.58,0x2b2038,0x070c1c,.12,.12,.95],[18.7,0x0b1430,0x02040c,.05,0,1],[24,0x0b1430,0x02040c,.05,0,1]];
const _b=new THREE.Color();
function pal(h){let i=0;while(i<K.length-2&&h>=K[i+1][0])i++;const a=K[i],b=K[i+1],f=sm(0,1,(h-a[0])/(b[0]-a[0]));
  S.hz.setHex(a[1]).lerp(_b.setHex(b[1]),f);S.zn.setHex(a[2]).lerp(_b.setHex(b[2]),f);S.B=a[3]+(b[3]-a[3])*f;S.W=a[4]+(b[4]-a[4])*f;S.NL=a[5]+(b[5]-a[5])*f}
// ---------- bayangan: proyeksi bodi mobil ke tanah searah matahari/bulan ----------
const SHM=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,
  stencilWrite:true,stencilFunc:THREE.NotEqualStencilFunc,stencilRef:1,stencilFail:THREE.ReplaceStencilOp,stencilZFail:THREE.ReplaceStencilOp,stencilZPass:THREE.ReplaceStencilOp}),
  PRX=new THREE.BoxGeometry(13,6.5,35).translate(0,4.2,0),PRB=new THREE.BoxGeometry(3.4,8,13).translate(0,6,0),SHS=[],_m=new THREE.Matrix4();
const shg=G=>{if(G.SH)return G.SH;const L=[G.P,G.A,G.D];let n=0;L.forEach(g=>n+=g.attributes.position.array.length);const a=new Float32Array(n);let o=0;L.forEach(g=>{a.set(g.attributes.position.array,o);o+=g.attributes.position.array.length});
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(a,3));return G.SH=r};
function shadows(){
  const cars=[pcar].concat(acars),proxy=lvl===1,dy=Math.max(.22,S.ld.y),sx=S.ld.x/dy,sz=S.ld.z/dy,op=S.ls*(1-.75*S.rr);SHM.opacity=op;const on=op>.012;
  for(let i=0;i<cars.length;i++){const c=cars[i];let m=SHS[i];if(!m){m=SHS[i]=new THREE.Mesh(PRX,SHM);m.matrixAutoUpdate=false;m.frustumCulled=false;m.renderOrder=-1;scene.add(m)}
    if(!on||!c||!c.visible||(c.position.x-cam.position.x)**2+(c.position.z-cam.position.z)**2>7e5){m.visible=false;continue}
    const u=c.userData,g=proxy||!u.G?(u.bk?PRB:PRX):shg(u.G);if(m.geometry!==g)m.geometry=g;
    c.updateMatrix();const k0=i?(((Math.floor(ai[i-1].p)%N)+N)%N):pl.i;if(!isFinite(k0)){m.visible=false;continue}
    const th=c.rotation.y,cs=Math.cos(th),sn=Math.sin(th),gx=c.position.x,gz=c.position.z,g1=(lx,lz)=>gh(gx+lx*cs+lz*sn,gz-lx*sn+lz*cs,k0),
      gc=g1(0,0),sf=(g1(0,-14)-g1(0,14))/28,sr=(g1(7,0)-g1(-7,0))/14,aa=sf*-sn+sr*cs,bb=sf*-cs+sr*-sn,ee=gc+.34-aa*gx-bb*gz,dt_=1-aa*sx-bb*sz;   // bidang tanah miring: y=aa*x+bb*z+ee
    _m.set(dt_+aa*sx,-sx,bb*sx,ee*sx, aa,dt_-1,bb,ee, aa*sz,-sz,dt_+bb*sz,ee*sz, 0,0,0,dt_);m.matrix.multiplyMatrices(_m,c.matrix);m.matrixWorldNeedsUpdate=true;m.visible=true}
  for(let i=cars.length;i<SHS.length;i++)SHS[i].visible=false}
// ---------- pantulan langit di mobil (cube map kecil yang diperbarui berkala) ----------
let ENV=null,envRes=0,envCv=null,envT=0;
function skyAt(x,y,z,hot,o){const t=Math.pow(cl(y*1.25+.04),.55);let r=S.hz.r+(S.zn.r-S.hz.r)*t,g=S.hz.g+(S.zn.g-S.hz.g)*t,b=S.hz.b+(S.zn.b-S.hz.b)*t;
  const ds=Math.max(0,x*S.sun.x+y*S.sun.y+z*S.sun.z),k=sm(-.15,.1,S.es),sg=(Math.pow(ds,6)*.2+Math.pow(ds,40)*.4+(hot?Math.pow(ds,hot)*2.6:0))*k;r+=SC.r*sg;g+=SC.g*sg;b+=SC.b*sg;
  if(hot){const dm=Math.max(0,x*S.moon.x+y*S.moon.y+z*S.moon.z),mg=Math.pow(dm,hot*.7)*1.5*sm(-.1,.2,S.em);r+=.7*mg;g+=.8*mg;b+=mg}
  if(y<0){const w=sm(0,-.2,y),f=.25+.75*S.B;r+=(.16*f-r)*w;g+=(.24*f-g)*w;b+=(.14*f-b)*w}
  o[0]=Math.min(255,r*255)|0;o[1]=Math.min(255,g*255)|0;o[2]=Math.min(255,b*255)|0}
const _o=[0,0,0];
function envUpdate(){const R=lvl===3?64:16;
  if(!ENV||envRes!==R){envRes=R;envCv=[];for(let i=0;i<6;i++){const c=document.createElement('canvas');c.width=c.height=R;envCv.push(c)}ENV=new THREE.CubeTexture(envCv);ver++}
  const hot=lvl===3?120:0;
  for(let f=0;f<6;f++){const x2=envCv[f].getContext('2d'),im=x2.createImageData(R,R),d=im.data;
    for(let j=0;j<R;j++)for(let i=0;i<R;i++){const u=2*(i+.5)/R-1,b=2*(j+.5)/R-1;let x,y,z;
      switch(f){case 0:x=1;y=-b;z=-u;break;case 1:x=-1;y=-b;z=u;break;case 2:x=u;y=1;z=b;break;case 3:x=u;y=-1;z=-b;break;case 4:x=u;y=-b;z=1;break;default:x=-u;y=-b;z=-1}
      const n=Math.hypot(x,y,z);skyAt(-x/n,y/n,z/n,hot,_o);const p=(j*R+i)*4;d[p]=_o[0];d[p+1]=_o[1];d[p+2]=_o[2];d[p+3]=255}
    x2.putImageData(im,0,0)}
  ENV.needsUpdate=true}
function envApply(g,on){const R=lvl===3?.32:.13;g.traverse(o=>{const m=o.material;if(m&&m.isMeshPhongMaterial){if(on){m.envMap=ENV;m.reflectivity=m===MD?R*.5:R;m.combine=THREE.MixOperation}else m.envMap=null;m.needsUpdate=true}})}
// ---------- bloom + lens flare (high) ----------
let post=null;const qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qs=new THREE.Scene(),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);qm.frustumCulled=false;qs.add(qm);
const QV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function postInit(){const sz=renderer.getDrawingBufferSize(new THREE.Vector2()),w=sz.x|0,h=sz.y|0;if(post&&post.w===w&&post.h===h)return post;
  if(post){post.rt.dispose();post.a.dispose();post.b.dispose()}
  const o={stencilBuffer:true,depthBuffer:true};let rt;try{rt=renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget?new THREE.WebGLMultisampleRenderTarget(w,h,o):new THREE.WebGLRenderTarget(w,h,o)}catch(e){rt=new THREE.WebGLRenderTarget(w,h,o)}
  const qw=Math.max(2,w>>2),qh=Math.max(2,h>>2),mk=()=>new THREE.WebGLRenderTarget(qw,qh,{depthBuffer:false});
  if(!post)post={mBright:new THREE.ShaderMaterial({uniforms:{t:{value:null},thr:{value:.8}},vertexShader:QV,fragmentShader:'uniform sampler2D t;uniform float thr;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));gl_FragColor=vec4(c*smoothstep(thr,thr+.25,l),1.);}'}),
    mBlur:new THREE.ShaderMaterial({uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:QV,fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec4 c=texture2D(t,vUv)*.227027;c+=texture2D(t,vUv+d*1.3846)*.316216;c+=texture2D(t,vUv-d*1.3846)*.316216;c+=texture2D(t,vUv+d*3.2308)*.070270;c+=texture2D(t,vUv-d*3.2308)*.070270;gl_FragColor=c;}'}),
    mComp:new THREE.ShaderMaterial({uniforms:{t:{value:null},tb:{value:null},str:{value:1},sun:{value:new THREE.Vector2(.5,.5)},sv:{value:0},asp:{value:1.7},fl:{value:1}},vertexShader:QV,
      fragmentShader:'uniform sampler2D t,tb;uniform float str,sv,asp,fl;uniform vec2 sun;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(tb,vUv).rgb*str;'
        +'if(sv>.01){vec2 dv=(vUv-sun)*vec2(asp,1.);float r=length(dv);vec3 f=vec3(1.,.85,.6)*exp(-r*7.)*.3;f+=vec3(1.,.9,.7)*exp(-abs(vUv.y-sun.y)*70.)*exp(-abs(vUv.x-sun.x)*2.2)*.22;vec2 ax=vec2(.5)-sun;'
        +'for(int i=0;i<4;i++){float k=.5+float(i)*.55;vec2 gp=sun+ax*k;float gr=.045+.02*float(i);float gd=length((vUv-gp)*vec2(asp,1.));vec3 gc=i==0?vec3(.4,.7,1.):(i==1?vec3(1.,.6,.3):(i==2?vec3(.5,1.,.6):vec3(.9,.5,1.)));f+=gc*smoothstep(gr,gr*.3,gd)*.1+gc*smoothstep(gr*1.25,gr,gd)*smoothstep(gr*.8,gr*1.05,gd)*.08;}'
        +'float ed=smoothstep(0.,.25,min(min(sun.x,1.-sun.x),min(sun.y,1.-sun.y)));c+=f*sv*fl*(.4+.6*ed);}gl_FragColor=vec4(c,1.);}'})};
  post.w=w;post.h=h;post.rt=rt;post.a=mk();post.b=mk();return post}
const _v=new V3();
function renderHigh(){const p=postInit(),U=p.mComp.uniforms,pass=(mat,tg)=>{qm.material=mat;renderer.setRenderTarget(tg);renderer.render(qs,qc)};
  renderer.setRenderTarget(p.rt);renderer.render(scene,cam);
  p.mBright.uniforms.t.value=p.rt.texture;p.mBright.uniforms.thr.value=.8-.12*S.NL;pass(p.mBright,p.a);
  for(let i=0;i<2;i++){p.mBlur.uniforms.t.value=p.a.texture;p.mBlur.uniforms.d.value.set((1+i)/p.a.width,0);pass(p.mBlur,p.b);p.mBlur.uniforms.t.value=p.b.texture;p.mBlur.uniforms.d.value.set(0,(1+i)/p.a.height);pass(p.mBlur,p.a)}
  _v.copy(S.sun).multiplyScalar(2500).add(cam.position).project(cam);
  const vis=_v.z<1&&_v.z>-1?sm(.02,.12,S.es)*(1-S.rr):0;
  U.t.value=p.rt.texture;U.tb.value=p.a.texture;U.str.value=.85+.45*S.NL;U.sun.value.set(_v.x*.5+.5,_v.y*.5+.5);U.sv.value=vis;U.asp.value=cam.aspect;U.fl.value=1;
  pass(p.mComp,null)}
function render(){if(lvl>=3&&!bloomFail){try{renderHigh();return}catch(e){bloomFail=true;try{renderer.setRenderTarget(null)}catch(_){}console.warn('bloom dimatikan',e)}}renderer.render(scene,cam)}
// ---------- per frame ----------
function sky(a,dt){
  const ca=Math.cos(a),sa=Math.sin(a);S.sun.set(ca,sa,.28).normalize();S.moon.set(-ca*.98,-sa,-.3).normalize();S.es=S.sun.y;S.em=S.moon.y;
  if(S.es>0){S.ld.copy(S.sun);S.ls=.38*sm(0,.25,S.es)+.05}else{S.ld.copy(S.moon);S.ls=.17*sm(0,.3,S.em)}
  const u=1-sm(0,.4,S.es);SC.setRGB(1,.97-.42*u,.85-.62*u);
  const rr=Math.min(1,(WX.R||0)*.8);S.rr=rr;
  if(lvl<1)return;
  if(lvl===1){dl.position.copy(S.ld).multiplyScalar(400);dl.position.y=Math.max(60,dl.position.y);return}
  pal(tod*24);NL=S.NL;const B=S.B,W=S.W,gy=_b.copy(RGY).multiplyScalar(.2+.8*B);
  S.hz.lerp(gy,rr*.75);S.zn.lerp(gy,rr*.85);
  scene.background.copy(S.hz);scene.fog.color.copy(S.hz);scene.fog.near=260-150*rr;scene.fog.far=1500-500*NL-650*rr;
  HEMI.intensity=.2+.72*B;HEMI.color.setRGB(.55+.45*B,.62+.38*B,1);
  if(S.es>0){dl.color.setRGB(1,.98-.38*cl(W*1.2),.92-.6*cl(W*1.2));dl.intensity=.08+.6*B}else{dl.color.setRGB(.6,.7,1);dl.intensity=.1+.1*sm(0,.3,S.em)}
  dl.position.copy(S.ld).multiplyScalar(400);dl.position.y=Math.max(60,dl.position.y);
  const r=Math.min(1,(.15+.85*B)*(1+W*.12)),g=Math.min(1,(.18+.82*B)*(1-W*.08)),b=Math.min(1,(.32+.68*B)*(1-W*.3));
  TM.forEach(m=>m.color.setRGB(r,g,b));GRM.color.setRGB(GRB.r*r,GRB.g*g,GRB.b*b);
  POOLM.opacity=.5*Math.min(1,LV()*1.3);lightStep();STR.material.opacity=Math.max(0,NL-.4)*1.6;
  skyU.hz.value.copy(S.hz);skyU.zn.value.copy(S.zn);skyU.sd.value.copy(S.sun);skyU.sc.value.copy(SC);skyU.k.value=sm(-.15,.1,S.es)*(1-.7*rr)}
const _c1=new THREE.Color(),NC=new THREE.Color(.07,.09,.16);
function pre(){
  if(lvl<=0)return;const dt=paused?0:FD,cp=cam.position,rr=S.rr;
  // matahari & bulan
  const horizon=sm(.4,0,S.es);
  sunD.position.copy(S.sun).multiplyScalar(2500).add(cp);sunH.position.copy(sunD.position);moonD.position.copy(S.moon).multiplyScalar(2500).add(cp);moonH.position.copy(moonD.position);
  const sv=S.es>-.07,mv=S.em>-.07;
  sunD.visible=sv;sunD.scale.setScalar(210*(1+.45*horizon));sunD.material.color.copy(SC);sunD.material.opacity=1-.85*rr;
  sunH.visible=sv&&lvl>=2;sunH.scale.setScalar(lvl===3?1300:800);sunH.material.color.copy(SC);sunH.material.opacity=(lvl===3?.55:.35)*(1-rr)*sm(-.07,.05,S.es);
  moonD.visible=mv;moonD.scale.setScalar(190*(1+.3*sm(.3,0,S.em)));moonD.material.color.setRGB(1,.93-.25*sm(.3,0,S.em),.82-.4*sm(.3,0,S.em));moonD.material.opacity=1-.8*rr;
  moonH.visible=mv&&lvl>=3;moonH.scale.setScalar(1100);moonH.material.color.setRGB(.55,.7,1);moonH.material.opacity=.5*sm(-.05,.25,S.em)*(1-S.es>0?1:0)*(1-rr)*(1-sm(-.1,.1,S.es));
  if(lvl>=2){SKY.position.copy(cp);
    const n=lvl===3?34:22,cr=Math.min(1,S.B),warm=S.W;_c1.setRGB(1,1,1).lerp(NC,1-Math.pow(cr,.8)).lerp(_b.setRGB(1,.74,.56),warm*.55);_c1.lerp(_b.setRGB(.5,.52,.56).multiplyScalar(.3+.7*cr),rr*.8);
    for(let i=0;i<CLD.length;i++){const c=CLD[i],on=i<n||rr>.3&&i<34;c.s.visible=on;if(!on)continue;c.a+=c.sp*dt*.0006;c.s.position.set(cp.x+Math.cos(c.a)*c.r,c.y,cp.z+Math.sin(c.a)*c.r);c.s.scale.set(c.w,c.w*.5,1);c.s.material.color.copy(_c1);c.s.material.opacity=Math.min(1,.7+.3*rr)}
    envT-=FD;if(!ENV||envT<=0){envT=lvl===3?.7:1.5;envUpdate()}}
  shadows();
  const cars=[pcar].concat(acars);for(const c of cars){if(c&&c.userData.ge!==ver){envApply(c,lvl>=2);c.userData.ge=ver}}}
function sync(){const L=LV();if(L===lvl)return;lvl=L;ver++;envT=0;
  SKY.visible=L>=2;if(L<2)CLD.forEach(c=>c.s.visible=false);
  if(L<1){sunD.visible=sunH.visible=moonD.visible=moonH.visible=false;SHS.forEach(m=>m.visible=false)}
  SDM.opacity=L>=1?0:.35;
  if(L<2){ENV=null;scene.background.set(0x9ccdf2);[pcar].concat(acars).forEach(c=>c&&envApply(c,false))}}
return{sync,sky,pre,render,get lvl(){return lvl}}})();

const clk=()=>{const t=tod*24,h=Math.floor(t),m=Math.floor((t-h)*60);return(NL>.5?'🌙 ':'☀ ')+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};

const RPF=['x','y','a','vx','vy','v','ov','br','ro','ni','p','w','free','tire','pm','ss','ax','i','pp','k'],DS=new Set(['ni','free','tire','pm','i','k']);let PTc=0;
if(MID==='daytona'){const e=document.querySelector('[data-cls="nascar"]');if(e)e.style.display='none';if(opt.cls==='nascar'){opt.cls='gt3';sv()}}
function rec(dt){RPL.acc+=dt;if(RPL.acc<.05)return;RPL.acc=0;const L=RPF.length,a=new Float32Array((ai.length+1)*L);[pl,...ai].forEach((c,j)=>RPF.forEach((f,q)=>a[j*L+q]=+c[f]||0));a.env=[tod,WX.R,WX.F,WX.S,WX.wt];RPL.fr.push(a);if(RPL.fr.length>9000)RPL.fr.shift()}
function rpApply(t){const n=RPL.fr.length,u=Math.max(0,Math.min(n-1.001,t/.05)),i=u|0,f=u-i,A=RPL.fr[i],B=RPL.fr[i+1]||A,L=RPF.length;if(A.env){tod=A.env[0];WX.R=A.env[1];WX.F=A.env[2];WX.S=A.env[3];WX.wt=A.env[4]}[pl,...ai].forEach((c,j)=>RPF.forEach((k,q)=>{const a=A[j*L+q],b=B[j*L+q];c[k]=k==='a'?a+wr(b-a)*f:DS.has(k)?a:a+(b-a)*f}))}
const rpCams=c=>c.k===3?['ROOF','TV','DRONE','REAR','FREE']:['HOOD','BUMPER','TV','DRONE','REAR','FREE'],rpMx=()=>(RPL.fr.length-1)*.05;
function rpCam(){const j=RPL.pl,c=j?ai[j-1]:pl,m=j?acars[j-1]:pcar,cl=rpCams(c),nm=cl.includes(RPL.cam)?RPL.cam:cl[0],ci=c.free?c.ni:(j?Math.floor(((c.p%N)+N)%N):pl.i),h=hxy(c.x,c.y,ci),t=performance.now()/1000;
  if(nm==='TV'){const g=Math.floor(ci/45),K=(g*45+22)%N,sd=g&1?1:-1;cam.fov=38;cam.near=4;cam.position.set(X[K]+NX[K]*sd*(TW/2+55),H[K]+22,Y[K]+NY[K]*sd*(TW/2+55));{const T=RPL.tv=RPL.tv||{x:c.x,y:h+4,z:c.y},d0=Math.hypot(T.x-c.x,T.z-c.y);if(d0>250){T.x=c.x;T.y=h+4;T.z=c.y}const k=.1;T.x+=(c.x-T.x)*k;T.y+=(h+4-T.y)*k;T.z+=(c.y-T.z)*k;cam.lookAt(T.x+Math.sin(t*1.3)*.6,T.y+Math.sin(t*.9)*.3,T.z);const dd=Math.hypot(cam.position.x-c.x,cam.position.z-c.y),tf=Math.max(12,Math.min(44,2*Math.atan(34/Math.max(60,dd))*57.3));RPL.tf=RPL.tf==null?tf:RPL.tf+(tf-RPL.tf)*.08;cam.fov=RPL.tf}}
  else if(nm==='FREE'){fdCam(c,h)}
  else if(nm==='REAR'){const o=c.k===3?[0,9,16]:c.k===2?[0,6,10]:[0,3.4,17];cam.fov=72;cam.near=1;m.updateMatrixWorld(true);cam.position.copy(m.localToWorld(new THREE.Vector3(o[0],o[1],o[2])));cam.lookAt(m.localToWorld(new THREE.Vector3(o[0],o[1]-.5,o[2]+40)))}
  else if(nm==='DRONE'){cam.fov=62;cam.near=4;cam.position.set(c.x+Math.sin(t*.25)*70,h+135,c.y+Math.cos(t*.25)*70);cam.lookAt(c.x,h,c.y)}
  else{const o=c.k===2?CAMB[1]:c.k===3?[0,12.5,-1]:nm==='HOOD'?[0,7.6,-6]:[0,2.8,-22];cam.fov=76;cam.near=1;m.updateMatrixWorld(true);cam.position.copy(m.localToWorld(new THREE.Vector3(o[0],o[1],o[2])));cam.lookAt(m.localToWorld(new THREE.Vector3(o[0],o[1]-.8,o[2]-40)));if(!j)pcar.visible=false}
  cam.updateProjectionMatrix();$('rpC').textContent=(j?'AI '+j:'KAMU')+' · '+nm}
function rpStep(dt){const mx=rpMx();if(RPL.play){RPL.t+=dt*RPL.sp;if(RPL.t>=mx){RPL.t=mx;RPL.play=0}}rpApply(RPL.t);$('rpS').value=RPL.t;$('rpT').textContent=fmtT(RPL.t)+' / '+fmtT(mx);$('rpP').textContent=RPL.play?'❚❚':'▶'}
function rpStart(){if(RPL.fr.length<4)return;RPL.on=1;RPL.t=0;RPL.play=1;RPL.sp=1;RPL.pl=0;RPL.cam='TV';st='replay';$('ov').style.display='none';$('cin').classList.remove('on');$('ptm').hidden=1;document.body.classList.add('rp');$('rpB').hidden=$('rpM').hidden=0;$('rpS').max=rpMx();$('rpX').textContent='1x'}
function rpStop(){RPL.on=0;document.body.classList.remove('rp');$('rpB').hidden=$('rpM').hidden=1}
$('rpS').oninput=e=>{RPL.t=+e.target.value};$('rpP').onclick=()=>{RPL.play=!RPL.play;if(RPL.play&&RPL.t>=rpMx()-.1)RPL.t=0};
$('rpL').onclick=()=>{RPL.t=Math.max(0,RPL.t-10)};$('rpF').onclick=()=>{RPL.t=Math.min(rpMx(),RPL.t+10)};
$('rpV').onclick=()=>{RPL.pl=(RPL.pl+ai.length)%(ai.length+1)};$('rpN').onclick=()=>{RPL.pl=(RPL.pl+1)%(ai.length+1)};
$('rpK').onclick=()=>{const l=rpCams(RPL.pl?ai[RPL.pl-1]:pl);RPL.cam=l[(l.indexOf(RPL.cam)+1)%l.length]};
$('rpX').onclick=e=>{RPL.sp=RPL.sp===1?2:RPL.sp===2?.5:1;e.target.textContent=RPL.sp+'x'};$('rpM').onclick=()=>{rpStop();toMenu()};
const PCAM={p:new THREE.Vector3(),l:new THREE.Vector3(),f:52,k:0,s3:0};
function pitCin(){const r=pl.rl;if(!pl.auto||!r||r.pm<2||pl.ret||st==='menu'){PTc=0;PCAM.k=0;PCAM.s3=0;$('ptm').hidden=1;$('cin').classList.remove('on');return 0}
  PTc+=FD;$('ptm').hidden=0;$('ptm').textContent='PIT '+PTc.toFixed(1)+'s';$('cin').classList.add('on');
  const sv=r.pm===3;if(sv)PCAM.s3+=FD;else PCAM.s3=0;
  const t=PTc,s=PCAM.s3,hh=hxy(pl.x,pl.y,pl.i),fx=Math.sin(pl.a),fz=-Math.cos(pl.a),rx=Math.cos(pl.a),rz=Math.sin(pl.a),sd=(NX[pl.i]*rx+NY[pl.i]*rz)*PSD>=0?1:-1,px=pl.x,pz=pl.y,qx=rx*sd,qz=rz*sd;
  const shot=sv?1+Math.floor(s/3.4)%5:0;let c0,c1,c2,l0,l1,l2,fv;
  if(shot===0){const an=Math.atan2(-qz,-qx)+Math.sin(t*.45)*1.05,d=54;c0=px+Math.cos(an)*d;c1=hh+15+Math.sin(t*.9)*4;c2=pz+Math.sin(an)*d;l0=px;l1=hh+4;l2=pz;fv=52}
  else if(shot===1){c0=px+fx*40+qx*16;c1=hh+7;c2=pz+fz*40+qz*16;l0=px+fx*4;l1=hh+3;l2=pz+fz*4;fv=44}
  else if(shot===2){const w0=px+fx*7+qx*8,w2=pz+fz*7+qz*8;c0=w0+qx*10+fx*5;c1=hh+5.5;c2=w2+qz*10+fz*5;l0=w0;l1=hh+3;l2=w2;fv=34}
  else if(shot===3){const sw=Math.sin(s*.4)*14;c0=px-fx*8+qx*sw;c1=hh+78;c2=pz-fz*8+qz*sw;l0=px;l1=hh;l2=pz;fv=50}
  else if(shot===4){c0=px-fx*42+qx*Math.sin(s*.5)*8;c1=hh+8;c2=pz-fz*42+qz*Math.sin(s*.5)*8;l0=px+fx*2;l1=hh+5;l2=pz+fz*2;fv=46}
  else{const o=Math.sin(s*.4)*10;c0=px-qx*46+fx*(-8+o);c1=hh+13;c2=pz-qz*46+fz*(-8+o);l0=px+qx*6;l1=hh+4;l2=pz+qz*6;fv=44}
  const k=PCAM.k?1-Math.exp(-FD*4.2):1;PCAM.k=1;
  PCAM.p.x+=(c0-PCAM.p.x)*k;PCAM.p.y+=(c1-PCAM.p.y)*k;PCAM.p.z+=(c2-PCAM.p.z)*k;PCAM.l.x+=(l0-PCAM.l.x)*k;PCAM.l.y+=(l1-PCAM.l.y)*k;PCAM.l.z+=(l2-PCAM.l.z)*k;PCAM.f+=(fv-PCAM.f)*k;
  cam.fov=PCAM.f;cam.near=1;cam.updateProjectionMatrix();cam.position.copy(PCAM.p);cam.lookAt(PCAM.l);return 1}
function loop(t){if(MPP)for(const k in ip)ip[k]=0;   // multiplayer: saat menu pause terbuka mobil dilepas dari kontrol
  const dt=Math.min(.033,(t-last)/1000||0);last=t;FD=dt;if(!paused){if(RPL.on)rpStep(dt);else{update(dt);if(st==='race'){rec(dt);try{flagStep(dt);radioStep(dt)}catch(_){}}}dayNight(dt)}draw();try{audio(dt)}catch(_){}requestAnimationFrame(loop)}
if(GFX)GFX.sync();
requestAnimationFrame(loop);
