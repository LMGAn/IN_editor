const SOURCE = 'Mage算例说明-面板坝.docx';

function tooltip(name, variable, meaning, values = '') {
  return {
    name,
    variable,
    meaning,
    values,
    source: SOURCE
  };
}

function normalizeTooltipKey(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
}

const ALIASES = {
  mxnfs: 'mxfs',
  nstg: 'nstg',
  nbaudd: 'nbuadd',
  nbuadd: 'nbuadd',
  nf: 'zerostg',
  nubar: 'nubar',
  typ: 'mdltyp',
  kx: 'pmbltcst',
  ky: 'pmbltcst',
  kz: 'pmbltcst',
  en: 'poro',
  sr0: 'sr0',
  nzk: 'nzk0',
  names: 'nmout',
  out: 'nmout',
  nodes: 'nmoutp',
  elements: 'nmoute'
};

const DEFINITIONS = {
  ndim: tooltip('计算维数', 'NDim', '计算模型的空间维数。', '2：二维；3：三维。'),
  ndimp: tooltip('每节点自由度数', 'NDimP', '每个节点的总自由度数。非渗流耦合时通常等于 NDim；渗流耦合时通常为 NDim + 1。'),
  iprcs: tooltip('计算过程控制', 'iPrcs', '控制整体分析过程。', '0：静力；1：静力 + 动力；2：静力 + 动力 + 震后固结。'),
  itin: tooltip('非线性迭代格式', 'ItIn', '非线性计算中的迭代/增量格式。', '1：整体迭代；2：中点增量。'),
  irst: tooltip('位移重置控制', 'iRst', '控制阶段计算中的位移是否重置及其重置方式。'),
  ifs: tooltip('稳定计算控制', 'iFS', '安全稳定计算模式控制。'),
  ists: tooltip('初始应力控制', 'iSTS', '控制初始应力来源或初始应力计算方式。'),
  iwet: tooltip('湿化计算开关', 'iWET', '控制是否进行湿化相关计算。'),
  icrp: tooltip('流变计算开关', 'iCRP', '控制是否进行流变/蠕变相关计算。'),
  islv: tooltip('线性方程求解器', 'iSlv', '线性方程组求解方法选择。', '-1：半带宽直接分解；-2：全带宽直接分解；大于 0：迭代法。'),

  mxit: tooltip('最大迭代次数', 'MxIt', '非线性迭代允许的最大迭代次数。'),
  errf0: tooltip('力收敛阈值', 'ErrF0', '力平衡收敛判据。'),
  cuf: tooltip('力单位系数', 'CUF', '旧版力单位换算系数；文档说明该参数容易导致误用，已基本废弃。'),

  mxfs: tooltip('最大折减次数', 'MxFs', '稳定计算中强度折减的最大次数。'),
  fss: tooltip('折减增量指数', 'FSS', '安全系数/强度折减增量控制参数。'),
  ah: tooltip('拟静力地震系数', 'ah', '拟静力法中的地震系数。'),
  iah: tooltip('地震作用方向', 'iah', '拟静力地震作用方向。', '1/2/3 分别表示 x/y/z 方向。'),

  isdpl: tooltip('碎石桩开关', 'iSdPl', '特殊结构/材料中的碎石桩计算开关。'),
  iwall: tooltip('防渗墙开关', 'iWall', '特殊结构/材料中的防渗墙或隔水墙计算开关。'),

  allnund: tooltip('总节点数', 'AllNuNd', '模型中的总节点数量。'),
  allnuem: tooltip('总单元数', 'AllNuEm', '模型中的总单元数量。'),
  nstg: tooltip('加载阶段数', 'NSTG / NStg', '计算加载阶段总数。'),
  allnubddsp: tooltip('位移边界节点总数', 'AllNuBdDsp', '所有阶段中位移约束边界节点的总数量。'),
  allnubdpwp: tooltip('孔压边界节点总数', 'AllNuBdPWP', '所有阶段中孔隙水压力边界节点的总数量。'),
  allnumat: tooltip('材料总数', 'AllNuMat', '模型中材料类型总数。'),
  max_nusfcup: tooltip('最大上游面数量', 'MAX_NuSfcUp', '三维情况下上游水面/迎水面条目的最大数量。'),
  max_nusfcdn: tooltip('最大下游面数量', 'MAX_NuSfcDn', '三维情况下下游水面条目的最大数量。'),
  max_nulnup: tooltip('最大上游线数量', 'MAX_NuLnUp', '二维情况下上游水位线条目的最大数量。'),
  max_nulndn: tooltip('最大下游线数量', 'MAX_NuLnDn', '二维情况下下游水位线条目的最大数量。'),
  nuoutp: tooltip('输出检查节点数', 'NuOutP', '需要监测/输出检查的节点数量。'),
  nuoute: tooltip('输出检查单元数', 'NuOutE', '需要监测/输出检查的单元数量。'),
  mxnmp: tooltip('最大节点编号', 'MxNmP', '节点编号的最大值。'),
  mxnme: tooltip('最大单元编号', 'MxNmE', '单元编号的最大值。'),
  zerostg: tooltip('清零阶段控制', 'ZeroStg / nf', '小于该阶段号的阶段位移清零或按文档规则处理。'),
  nubar: tooltip('杆/筋单元数', 'NuBar / Nubar', '加筋、杆件或类似特殊单元数量。'),
  iord: tooltip('自由度排序方式', 'iOrd', '方程自由度排列方式。', '1：按节点混排；2：按节点块排列；3：按坐标方向块排列。'),

  maxit: tooltip('线性求解最大迭代次数', 'maxit', '迭代求解器允许的最大迭代次数。'),
  tol: tooltip('线性求解容差', 'tol', '迭代求解器收敛容差。'),
  coef: tooltip('GJ 系数', 'coef', '求解控制中的 GJ 系数。'),
  omega: tooltip('SSOR 系数', 'omega', 'SSOR 预条件相关松弛系数。'),
  icho: tooltip('预条件类型', 'icho', '预条件或求解控制选项。'),
  ipre: tooltip('收敛准则', 'ipre', '迭代求解的收敛准则选择。'),
  icc: tooltip('收敛检查控制', 'icc', '迭代求解收敛检查方式。'),
  iinc: tooltip('收敛检查间隔', 'iinc', '迭代过程中进行收敛检查的步间隔。'),

  no: tooltip('序号', 'No', '当前表中的行号、阶段号或材料序号。'),
  indoptall: tooltip('节点优化顺序', 'iNdOptAll', '该阶段节点编号/自由度优化顺序控制。', '例如 231 表示按 y、z、x 优先级优化。'),
  neadd: tooltip('新增单元数', 'NEAdd', '该阶段新增的单元数量。'),
  nbadd: tooltip('新增位移边界数', 'NBAdd', '该阶段新增的位移约束边界数量。'),
  nbuadd: tooltip('新增水头/孔压边界数', 'NBUAdd / NBAUdd', '该阶段新增的水头或孔压相关边界数量。'),
  nmat: tooltip('材料变更数量', 'NMat', '该阶段发生材料参数变更的材料数量。'),
  nfld: tooltip('荷载增量节点数', 'NFLd', '该阶段施加力增量的节点数量。'),
  nstep: tooltip('阶段子步数', 'NStep', '该阶段划分的计算子步数。'),
  stcdt: tooltip('阶段时间增量', 'StcDT', '该阶段的时间增量或步长。'),
  npu: tooltip('孔压输入节点数', 'NPU', '该阶段孔隙水压力输入节点数量。'),
  nusfcup: tooltip('上游水面数量', 'NuSfcUp', '三维情况下上游水面条目数量。'),
  nusfcdn: tooltip('下游水面数量', 'NuSfcDn', '三维情况下下游水面条目数量。'),
  nulnup: tooltip('上游水位线数量', 'NuLnUp', '二维情况下上游水位线条目数量。'),
  nulndn: tooltip('下游水位线数量', 'NuLnDn', '二维情况下下游水位线条目数量。'),
  wtlvup: tooltip('上游水位', 'WtLvUp', '该阶段上游水位。'),
  wtlvdn: tooltip('下游水位', 'WtLvDn', '该阶段下游水位。'),
  stcctr: tooltip('阶段计算/输出控制', 'StcCtr', '控制该阶段是否计算、是否打印或保存中间结果。', '-1：停止；0：不计算；1/2：计算并输出；3/4：计算但不打印，按中间结果存储。'),

  mdltyp: tooltip('材料模型类型', 'MdlTyp / Typ', '材料本构模型编号。不同编号对应不同材料模型，后续参数槽位含义随模型类型变化。'),
  mdlcst: tooltip('材料模型参数槽位', 'MdlCst', '材料模型参数。具体含义随 Typ/MdlTyp 的材料模型类型变化。'),
  pmbltcst: tooltip('渗透系数', 'PmbltCst', 'X/Y/Z 方向渗透系数，单位通常为 m/s。', '文档中 100 表示上游堆石料，200 表示下游堆石料，0 表示不透水材料。'),
  nzk0: tooltip('废弃参数', 'NZK0 / NZK', '文档中标注为弃用或未使用的控制参数。'),
  isc0: tooltip('废弃参数', 'ISC0', '文档中标注为弃用或未使用的控制参数。'),
  gama: tooltip('天然容重', 'Gama', '材料天然容重。'),
  gmsat: tooltip('饱和容重', 'GMsat', '材料饱和容重。'),
  poro: tooltip('初始孔隙率', 'Poro / EN', '材料初始孔隙率。'),
  sr0: tooltip('初始饱和度', 'SR0 / Sr0', '材料初始饱和度。'),

  nmout: tooltip('输出检查名称', 'Names of Out nodes/elements', '用于指定需要监测或输出检查的节点/单元编号。'),
  nmoutp: tooltip('输出检查节点编号', 'NmOutP / Names of Out nodes', '需要监测或输出检查的节点编号列表。'),
  nmoute: tooltip('输出检查单元编号', 'NmOutE / Names of Out Elements', '需要监测或输出检查的单元编号列表。')
};

function makeParameterTooltips(columns, context) {
  const result = {};

  for (const column of columns || []) {
    result[column] = findTooltip(column, context);
  }

  return result;
}

function makeColumnTooltips(columns, context) {
  return (columns || []).map((column, index) => findTooltip(column, context, index));
}

function makeSectionTooltip(kind) {
  if (kind === 'outputNodes') {
    return DEFINITIONS.nmoutp;
  }
  if (kind === 'outputElements') {
    return DEFINITIONS.nmoute;
  }
  if (kind === 'wetting') {
    return tooltip(
      '湿化参数块',
      'WETT / WetTyp / WetCst',
      '湿化材料分区、湿化模型类型及湿化模型参数。',
      'Wet1：a,b,Dw；Wet2：a,b,d,σ3d,Dw；Wet3：bw,mw,βw,dw,ηw,nw。'
    );
  }
  if (kind === 'creepParameters') {
    return tooltip(
      '流变参数块',
      'CP(I,J), I=1,9',
      '流变/蠕变模型类型及 8 个参数槽位。',
      'Crp1：Tp,α,b,d；Crp2：Tp,α,b,d,mc,β,nc,Lc；Crp3：Tp,α,b,d,mc,ms,c,σ3d,Lc；Crp4：Tp,α,b,mc,ml,c,nc,nl。'
    );
  }
  return null;
}

function makeCellTooltipHints(kind) {
  if (kind === 'materials') {
    return { kind: 'materialModelSlots' };
  }
  return null;
}

function findTooltip(column, context, index) {
  if (context === 'nodeCoordinates') {
    return makeNodeCoordinateTooltip(column, index);
  }
  if (context === 'elements') {
    return makeElementTooltip(column, index);
  }
  if (context === 'displacementBoundary') {
    return makeDisplacementTooltip(column, index);
  }
  if (context === 'waterSurfaceUp' || context === 'waterSurfaceDown') {
    return makeWaterSurfaceTooltip(column, index, context);
  }
  if (context === 'materials') {
    return makeMaterialTooltip(column, index);
  }
  if (context === 'outputNodes') {
    return DEFINITIONS.nmoutp;
  }
  if (context === 'outputElements') {
    return DEFINITIONS.nmoute;
  }

  const key = resolveKey(column);
  return DEFINITIONS[key] || null;
}

function resolveKey(column) {
  const key = normalizeTooltipKey(column);
  return ALIASES[key] || key;
}

function makeNodeCoordinateTooltip(column, index) {
  if (index === 0 || normalizeTooltipKey(column) === 'node') {
    return tooltip('节点编号', 'k', '节点坐标表中的节点编号。');
  }
  const axis = ['X', 'Y', 'Z'][index - 1] || column;
  return tooltip(`${axis} 坐标`, `COOR(${axis})`, `节点在 ${axis} 方向的坐标值。`);
}

function makeElementTooltip(column, index) {
  if (index === 0) {
    return tooltip('单元编号', 'k', '单元拓扑表中的单元编号。');
  }
  if (index === 1) {
    return tooltip('单元类型', 'EleTyp', '单元类型编号。', '38：六面体；36：三棱柱；35：棱锥；34：四面体；24：四边形；32/22/31：接触面/线/三角面相关单元。');
  }
  if (index >= 2 && index <= 21) {
    return tooltip('单元拓扑节点', `LOE / IPE slot ${index - 1}`, '单元拓扑节点编号槽位。', '-1 表示该槽位未使用或作为填充位。');
  }
  if (index === 22) {
    return tooltip('材料编号', 'MatTyp / IEM', '该单元采用的材料编号。');
  }
  return findTooltip(column);
}

function makeDisplacementTooltip(column, index) {
  if (index === 0) {
    return tooltip('约束节点编号', 'IB0', '位移约束所在节点编号。');
  }
  if (index >= 1 && index <= 4) {
    return tooltip('位移约束标志', 'FxIdxDsp', '位移约束方向标志。', '1 表示该方向约束；0 表示自由。具体方向顺序按源格式。');
  }
  if (index === 5 || index === 6) {
    return tooltip('约束位移值', 'FxDsp0', '给定的位移约束值，按源格式方向顺序排列。');
  }
  if (index === 7) {
    return tooltip('边界类型', 'Boundary Type', '源文件中的边界分类/类型字段。');
  }
  return findTooltip(column);
}

function makeWaterSurfaceTooltip(column, index, context) {
  const side = context === 'waterSurfaceUp' ? '上游' : '下游';
  if (index === 0) {
    return tooltip(`${side}水面记录编号`, context === 'waterSurfaceUp' ? 'IUH' : 'IDH', `${side}水面信息记录编号或源记录代码。`);
  }
  if (index === 1) {
    return tooltip('水面面片类型', 'WATERTYP', '迎水面/水面面片类型编号。', '样例中常见 24，表示四边形面。');
  }
  if (index >= 2 && index <= 5) {
    return tooltip(`${side}水面拓扑节点`, context === 'waterSurfaceUp' ? 'NdInSfcUp' : 'NdInSfcDn', `${side}水面面片的节点编号槽位。`);
  }
  if (index >= 6) {
    return tooltip('填充位', 'padding', '水面拓扑的保留/填充槽位。', '-1 表示未使用。');
  }
  return findTooltip(column);
}

function makeMaterialTooltip(column, index) {
  if (index === 0 || normalizeTooltipKey(column) === 'no') {
    return tooltip('材料序号', 'No', '材料参数表中的材料编号/序号。');
  }

  const resolved = resolveKey(column);
  if (DEFINITIONS[resolved]) {
    return DEFINITIONS[resolved];
  }

  if (index >= 2 && index <= 22) {
    return tooltip('材料模型参数槽位', `MdlCst[${index - 1}]`, '材料模型参数槽位。具体含义随 Typ/MdlTyp 的材料模型类型变化。', '例如 E-B 模型中前几项可对应 c、φ、Δφ、Rf、K、Kur、n、Kb、m。');
  }

  return findTooltip(column);
}

module.exports = {
  makeParameterTooltips,
  makeColumnTooltips,
  makeSectionTooltip,
  makeCellTooltipHints,
  normalizeTooltipKey
};
