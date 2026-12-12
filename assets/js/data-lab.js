/* 实验模拟 · 数据层（人教版2019课标版核心实验）
 * 每个实验: {id, subject, name, book, tag, principle, steps[], params[], conclusion, svg}
 * params: {key,label,min,max,step,unit,def}  —— 滑块参数
 * svg: 绘制函数标识，对应 LabDraw 中的方法
 * 数据层纯数据，不碰 DOM
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};

  MC.LABS = [
    /* ============ 生物 ============ */
    {
      id: 'bio-osmo', subject: 'bio', name: '质壁分离与复原', book: '必修1', svg: 'osmosis',
      principle: '成熟植物细胞在外界溶液浓度高时失水，原生质层收缩与细胞壁分离；浓度低时吸水复原。原生质层伸缩性大于细胞壁是关键内因。',
      steps: ['制作紫色洋葱鳞片叶外表皮临时装片', '低倍镜观察中央大液泡和原生质层位置', '从盖玻片一侧滴入蔗糖溶液，另一侧吸引', '观察质壁分离', '再滴清水，观察复原'],
      params: [{ key: 'conc', label: '外界蔗糖浓度', min: 0, max: 0.5, step: 0.05, unit: 'mol/L', def: 0.3 }],
      conclusion: '浓度≥0.3 g/mL 出现明显质壁分离；清水复原。死细胞不会发生质壁分离。'
    },
    {
      id: 'bio-enzyme', subject: 'bio', name: '影响酶活性的因素', book: '必修1', svg: 'enzyme',
      principle: '酶活性受温度和pH影响，存在最适值；过酸过碱高温使酶空间结构破坏而永久失活，低温只抑制活性可恢复。',
      steps: ['设置温度/pH梯度', '每组加入等量酶和底物', '控制其他变量相同', '测定反应速率', '绘制活性曲线'],
      params: [
        { key: 'factor', label: '影响因素', type: 'select', options: [['temp', '温度'], ['ph', 'pH']], def: 'temp' },
        { key: 'val', label: '当前值', min: 0, max: 100, step: 1, unit: '', def: 37 }
      ],
      conclusion: '温度过高或pH偏离最适值，酶活性下降甚至失活；低温抑制但可恢复。'
    },
    {
      id: 'bio-photo', subject: 'bio', name: '光照强度与光合速率', book: '必修1', svg: 'photosynthesis',
      principle: '光合速率随光照强度增加而上升，达到光饱和点后不再增加；光补偿点时光合=呼吸，净光合为零。',
      steps: ['用不同功率光源或改变距离', '以O₂释放量或CO₂吸收量为指标', '记录各光强下的净光合速率', '绘制光强-光合速率曲线'],
      params: [
        { key: 'light', label: '光照强度', min: 0, max: 100, step: 1, unit: '%', def: 60 },
        { key: 'co2', label: 'CO₂浓度', min: 100, max: 1000, step: 50, unit: 'ppm', def: 400 }
      ],
      conclusion: '低光强时光合随光强线性增加；达光饱和点后受CO₂浓度、温度限制。净光合=总光合−呼吸。'
    },
    {
      id: 'bio-respire', subject: 'bio', name: '细胞呼吸方式比较', book: '必修1', svg: 'respiration',
      principle: '有氧呼吸彻底氧化分解葡萄糖生成CO₂和H₂O，释放大量能量；无氧呼吸生成酒精和CO₂或乳酸，释放少量能量。',
      steps: ['设置有氧与无氧两组装置', '检测CO₂产生（澄清石灰水变浑浊）', '检测酒精（酸性重铬酸钾变灰绿）', '比较能量释放'],
      params: [{ key: 'o2', label: '氧气供应', min: 0, max: 100, step: 5, unit: '%', def: 100 }],
      conclusion: '有氧呼吸释放能量约为无氧呼吸的十多倍；无氧呼吸只在第一阶段产生ATP。'
    },
    {
      id: 'bio-mitosis', subject: 'bio', name: '观察根尖有丝分裂', book: '必修1', svg: 'mitosis',
      principle: '有丝分裂分为前期、中期、后期、末期，染色体复制一次、细胞分裂一次，子细胞染色体数目与亲代相同。',
      steps: ['装片制作：解离→漂洗→染色→制片', '低倍镜找到分生区细胞', '高倍镜观察各时期细胞', '识别染色体行为特征'],
      params: [{ key: 'phase', label: '分裂时期', type: 'select', options: [['0', '间期'], ['1', '前期'], ['2', '中期'], ['3', '后期'], ['4', '末期']], def: '2' }],
      conclusion: '中期染色体着丝粒排列在赤道板上，是观察染色体形态数目的最佳时期。装片细胞已死亡，看不到动态过程。'
    },
    {
      id: 'bio-meiosis', subject: 'bio', name: '减数分裂染色体行为', book: '必修2', svg: 'meiosis',
      principle: '染色体复制一次、细胞连续分裂两次。减Ⅰ同源染色体分离，减Ⅱ姐妹染色单体分离，最终染色体数目减半。',
      steps: ['观察减Ⅰ前期联会与四分体', '观察减Ⅰ后期同源染色体分离', '观察减Ⅱ后期着丝粒分裂', '比较精卵形成差异'],
      params: [{ key: 'stage', label: '分裂阶段', type: 'select', options: [['0', '减Ⅰ前期(联会)'], ['1', '减Ⅰ中期'], ['2', '减Ⅰ后期'], ['3', '减Ⅱ后期']], def: '0' }],
      conclusion: '染色体数目减半发生在减Ⅰ末期；着丝粒分裂发生在减Ⅱ后期。'
    },
    {
      id: 'bio-mendel', subject: 'bio', name: '性状分离比模拟', book: '必修2', svg: 'mendel',
      principle: '杂合子自交，等位基因随同源染色体分离进入不同配子，雌雄配子随机结合，F₂显性:隐性≈3:1。',
      steps: ['两个小桶分别代表雌雄生殖器官', '彩球代表配子，D和d各半', '随机抓取并组合，记录', '重复多次统计比例'],
      params: [{ key: 'n', label: '模拟次数', min: 10, max: 500, step: 10, unit: '次', def: 100 }],
      conclusion: '样本量越大越接近3:1；抓取后须放回摇匀，保证每种配子被抓取概率相等。'
    },
    {
      id: 'bio-dna', subject: 'bio', name: 'DNA半保留复制', book: '必修2', svg: 'dnarep',
      principle: 'DNA复制时两条链解开，各自作为模板合成互补链，每个子代DNA含一条母链和一条新链。',
      steps: ['用¹⁵N标记亲代DNA', '转入¹⁴N培养基培养', '提取DNA密度梯度离心', '观察各代条带位置'],
      params: [{ key: 'gen', label: '复制代数', type: 'select', options: [['0', '亲代'], ['1', '第1代'], ['2', '第2代']], def: '1' }],
      conclusion: '第1代全为中带（¹⁵N/¹⁴N），第2代中带:轻带=1:1，证明半保留复制。'
    },
    {
      id: 'bio-pop', subject: 'bio', name: '种群数量增长曲线', book: '选必2', svg: 'population',
      principle: '理想条件下呈J型增长（增长率不变）；自然条件下受环境容纳量K限制呈S型增长，K/2时增长速率最大。',
      steps: ['设置培养条件', '定期取样计数（血细胞计数板）', '绘制增长曲线', '分析K值和增长速率'],
      params: [
        { key: 'model', label: '增长模型', type: 'select', options: [['j', 'J型'], ['s', 'S型']], def: 's' },
        { key: 'K', label: '环境容纳量K', min: 50, max: 500, step: 10, unit: '', def: 300 }
      ],
      conclusion: 'J型增长率不变；S型增长速率在K/2最大，K值时为零。改善环境可提高K值。'
    },
    {
      id: 'bio-energy', subject: 'bio', name: '生态系统能量流动', book: '选必2', svg: 'energy',
      principle: '能量沿食物链单向流动、逐级递减，相邻营养级传递效率约10%~20%。',
      steps: ['确定各营养级同化量', '计算传递效率', '绘制能量金字塔', '分析能量去向'],
      params: [{ key: 'eff', label: '传递效率', min: 10, max: 20, step: 1, unit: '%', def: 10 }],
      conclusion: '能量金字塔永远正立；粪便量属于上一营养级的同化量。'
    },
    {
      id: 'bio-nerve', subject: 'bio', name: '神经冲动的产生与传导', book: '选必1', svg: 'nerve',
      principle: '静息时K⁺外流形成外正内负；受刺激时Na⁺内流形成动作电位（外负内正）。兴奋在神经纤维上双向传导，在突触处单向传递。',
      steps: ['静息电位测量', '给予适宜刺激', '记录动作电位变化', '观察突触传递方向'],
      params: [{ key: 'stim', label: '刺激强度', min: 0, max: 100, step: 5, unit: '%', def: 60 }],
      conclusion: '动作电位是全或无的，达阈值后峰值与刺激强度无关；突触传递单向是因递质只由突触前膜释放。'
    },

    /* ============ 物理 ============ */
    {
      id: 'phy-projectile', subject: 'phy', name: '平抛运动', book: '必修二', svg: 'projectile',
      principle: '平抛运动水平方向匀速、竖直方向自由落体，合运动轨迹为抛物线。',
      steps: ['斜槽末端调水平', '小球从同一位置静止释放', '描出轨迹各点', '分解分析两方向运动'],
      params: [
        { key: 'v0', label: '初速度', min: 1, max: 10, step: 0.5, unit: 'm/s', def: 5 },
        { key: 'h', label: '下落高度', min: 1, max: 20, step: 1, unit: 'm', def: 5 }
      ],
      conclusion: '飞行时间只由高度决定 t=√(2h/g)；水平射程由初速度和高度共同决定。'
    },
    {
      id: 'phy-accel', subject: 'phy', name: '探究加速度与力、质量的关系', book: '必修一', svg: 'accel',
      principle: '控制变量法：质量一定时加速度与合外力成正比；力一定时加速度与质量成反比（与1/m成正比）。',
      steps: ['平衡摩擦力', '保持小车质量不变改变拉力', '保持拉力不变改变小车质量', '作a-F和a-1/m图像'],
      params: [
        { key: 'F', label: '拉力', min: 0.1, max: 2, step: 0.1, unit: 'N', def: 1 },
        { key: 'm', label: '小车质量', min: 0.2, max: 2, step: 0.1, unit: 'kg', def: 1 }
      ],
      conclusion: 'a=F/m。砝码质量远小于小车质量时，砝码重力才近似等于小车所受拉力。'
    },
    {
      id: 'phy-vector', subject: 'phy', name: '力的合成（平行四边形定则）', book: '必修一', svg: 'vector',
      principle: '两个共点力的合力是以两力为邻边所作平行四边形的对角线；矢量运算遵循平行四边形定则。',
      steps: ['确定标度', '按比例画出两个分力', '作平行四边形得对角线', '量出合力大小方向'],
      params: [
        { key: 'f1', label: '力F₁', min: 1, max: 10, step: 0.5, unit: 'N', def: 6 },
        { key: 'f2', label: '力F₂', min: 1, max: 10, step: 0.5, unit: 'N', def: 5 },
        { key: 'ang', label: '夹角', min: 0, max: 180, step: 5, unit: '°', def: 60 }
      ],
      conclusion: '合力范围 |F₁−F₂| ≤ F ≤ F₁+F₂；夹角越大合力越小。'
    },
    {
      id: 'phy-energy', subject: 'phy', name: '验证机械能守恒定律', book: '必修二', svg: 'mech-energy',
      principle: '自由落体过程中重力势能减少量等于动能增加量，机械能守恒（忽略阻力）。',
      steps: ['重物拖纸带自由下落', '打点计时器记录', '测各点速度', '比较mgh与½mv²'],
      params: [{ key: 'h', label: '下落高度', min: 0.2, max: 2, step: 0.1, unit: 'm', def: 1 }],
      conclusion: '不需要测质量（两边约去）；动能增量略小于势能减少量，因为阻力做负功。'
    },
    {
      id: 'phy-circle', subject: 'phy', name: '圆周运动与向心力', book: '必修二', svg: 'circular',
      principle: '向心力指向圆心，只改变速度方向不改变大小。F=mv²/r=mω²r。',
      steps: ['让小球做匀速圆周运动', '改变速度或半径', '观察向心力变化', '验证F与v²成正比、与r成反比'],
      params: [
        { key: 'v', label: '线速度', min: 1, max: 8, step: 0.5, unit: 'm/s', def: 4 },
        { key: 'r', label: '半径', min: 0.2, max: 2, step: 0.1, unit: 'm', def: 1 }
      ],
      conclusion: '向心力是效果力，受力分析时不要额外画。向心力不做功。'
    },
    {
      id: 'phy-electric', subject: 'phy', name: '带电粒子在电场中偏转', book: '必修三', svg: 'efield',
      principle: '带电粒子垂直进入匀强电场做类平抛运动，横向偏转量 y=qUL²/(2mv₀²d)。',
      steps: ['粒子经加速电场获得初速度', '垂直进入偏转电场', '观察偏转轨迹', '改变电压看偏转量变化'],
      params: [
        { key: 'U', label: '偏转电压', min: 10, max: 200, step: 10, unit: 'V', def: 100 },
        { key: 'v0', label: '初速度', min: 1, max: 10, step: 0.5, unit: '×10⁶m/s', def: 5 }
      ],
      conclusion: '偏转量与电压成正比、与初速度平方成反比。示波管即利用此原理。'
    },
    {
      id: 'phy-magnetic', subject: 'phy', name: '带电粒子在磁场中运动', book: '选必二', svg: 'mfield',
      principle: '洛伦兹力提供向心力，粒子做匀速圆周运动，半径 r=mv/(qB)，周期 T=2πm/(qB)与速度无关。',
      steps: ['粒子垂直射入匀强磁场', '用左手定则判断受力方向', '观察圆周轨迹', '改变速度看半径变化'],
      params: [
        { key: 'v', label: '粒子速度', min: 1, max: 10, step: 0.5, unit: '×10⁶m/s', def: 5 },
        { key: 'B', label: '磁感应强度', min: 0.1, max: 2, step: 0.1, unit: 'T', def: 1 }
      ],
      conclusion: '洛伦兹力永不做功；周期与速度无关是回旋加速器的基础。'
    },
    {
      id: 'phy-circuit', subject: 'phy', name: '闭合电路欧姆定律', book: '必修三', svg: 'circuit',
      principle: '闭合电路中电流 I=E/(R+r)，路端电压 U=E−Ir，随外电阻增大路端电压增大。',
      steps: ['连接电路', '改变外电阻R', '测电流和路端电压', '作U-I图像求E和r'],
      params: [
        { key: 'R', label: '外电阻', min: 0.5, max: 10, step: 0.5, unit: 'Ω', def: 4 },
        { key: 'r', label: '内阻', min: 0.1, max: 3, step: 0.1, unit: 'Ω', def: 1 }
      ],
      conclusion: 'U-I图像纵截距为电动势E，斜率绝对值为内阻r。外电路断路时U=E。'
    },
    {
      id: 'phy-pendulum', subject: 'phy', name: '用单摆测重力加速度', book: '选必一', svg: 'pendulum',
      principle: '小角度摆动时单摆做简谐运动，周期 T=2π√(l/g)，与摆球质量和振幅无关。',
      steps: ['测量摆长（悬点到球心）', '小角度（<5°）释放', '从平衡位置计时测多次全振动', '由T²-l图像求g'],
      params: [
        { key: 'l', label: '摆长', min: 0.2, max: 2, step: 0.1, unit: 'm', def: 1 },
        { key: 'g', label: '重力加速度', min: 9, max: 10, step: 0.1, unit: 'm/s²', def: 9.8 }
      ],
      conclusion: '计时从平衡位置开始（速度最大误差小），测30~50次全振动取平均。'
    },
    {
      id: 'phy-wave', subject: 'phy', name: '机械波的形成与描述', book: '选必一', svg: 'wave',
      principle: '机械波传播振动形式和能量，介质质点只在平衡位置附近振动不随波迁移。v=λf=λ/T。',
      steps: ['观察波源带动相邻质点', '识别波峰波谷与波长', '测量周期和振幅', '改变频率看波长变化'],
      params: [
        { key: 'f', label: '频率', min: 0.5, max: 5, step: 0.1, unit: 'Hz', def: 2 },
        { key: 'A', label: '振幅', min: 5, max: 40, step: 1, unit: 'cm', def: 20 }
      ],
      conclusion: '波从一种介质进入另一种介质，频率不变，波速和波长改变。'
    },
    {
      id: 'phy-optics', subject: 'phy', name: '光的折射与全反射', book: '选必一', svg: 'optics',
      principle: '折射定律 n=sini/sinr=c/v；光从光密介质射向光疏介质且入射角大于临界角时发生全反射，sinC=1/n。',
      steps: ['让光从空气射入玻璃', '改变入射角测折射角', '计算折射率', '光从玻璃射向空气观察全反射'],
      params: [
        { key: 'n', label: '玻璃折射率', min: 1.2, max: 2, step: 0.05, unit: '', def: 1.5 },
        { key: 'ang', label: '入射角', min: 0, max: 89, step: 1, unit: '°', def: 45 }
      ],
      conclusion: '临界角 sinC=1/n；光导纤维利用全反射传输光信号。'
    },
    {
      id: 'phy-photoelectric', subject: 'phy', name: '光电效应', book: '选必三', svg: 'photoelectric',
      principle: '光照射金属逸出电子，光子能量 ε=hν，光电效应方程 Ek=hν−W₀。存在截止频率，瞬时发生。',
      steps: ['用不同频率光照射锌板', '观察验电器指针张角', '测遏止电压', '验证 Ek 与光强无关'],
      params: [
        { key: 'freq', label: '入射光频率', min: 3, max: 12, step: 0.1, unit: '×10¹⁴Hz', def: 8 },
        { key: 'W', label: '逸出功', min: 1, max: 5, step: 0.1, unit: 'eV', def: 2.3 }
      ],
      conclusion: '光电子最大初动能只与频率有关，与光强无关；能否发生取决于频率是否超过截止频率。'
    },
    {
      id: 'phy-gas', subject: 'phy', name: '气体等温变化（玻意耳定律）', book: '选必三', svg: 'gaslaw',
      principle: '一定质量的气体在温度不变时，压强与体积成反比 pV=常数，p-V图像为双曲线。',
      steps: ['封闭一定质量气体', '缓慢改变体积', '测对应压强', '作p-V图像验证'],
      params: [
        { key: 'V', label: '体积', min: 1, max: 10, step: 0.5, unit: 'L', def: 4 },
        { key: 'T', label: '温度', min: 200, max: 400, step: 10, unit: 'K', def: 300 }
      ],
      conclusion: 'pV/T=常数（一定质量理想气体）；温度不变时p与V成反比。'
    }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = MC.LABS;
})(typeof window !== 'undefined' ? window : globalThis);
