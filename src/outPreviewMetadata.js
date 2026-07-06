const {
  makeParameterTooltips,
  makeColumnTooltips
} = require('./inTooltipDefinitions');

function enrichOutSections(sections, lines, options = {}) {
  const fileKind = detectOutFileKind(options.fileName || '', lines);

  if (!hasContent(lines)) {
    sections.splice(0, sections.length, makeSyntheticRawSection('out-empty', 'Empty Output / 空输出文件', '该 .out 文件为空，可能表示该输出类别未生成数据。', ['空文件']));
    return 'emptyOut';
  }

  if (fileKind === 'checkOut') {
    enrichCheckOut(sections);
    return fileKind;
  }

  if (fileKind === 'numericOut') {
    enrichNumericOut(sections);
    return fileKind;
  }

  if (fileKind === 'mainOut') {
    enrichMainOut(sections);
    return fileKind;
  }

  return fileKind;
}

function detectOutFileKind(fileName, lines) {
  const lowerName = String(fileName || '').toLowerCase();
  if (/_check\.out$/.test(lowerName)) return 'checkOut';
  if (/_dnacm\.out$/.test(lowerName)) return 'numericOut';
  if (/_main\.out$/.test(lowerName) || lowerName === 'main.out' || lowerName.endsWith('main.out')) return 'mainOut';

  const content = lines.join('\n').trim();
  if (!content) return 'emptyOut';
  if (/^Static analysis\s*$/i.test(content)) return 'checkOut';
  return 'genericOut';
}

function hasContent(lines) {
  return lines.some((line) => line.trim());
}

function makeSyntheticRawSection(id, title, message, badges) {
  return {
    id,
    kind: 'raw',
    title,
    displayTitle: title,
    semanticKind: 'outEmpty',
    displayMode: 'rawCompact',
    emptyState: message,
    lineStart: 1,
    lineEnd: 1,
    sourceLineStart: 1,
    sourceLineEnd: 1,
    collapsed: false,
    rowCount: 0,
    rawText: '',
    editable: false,
    badges
  };
}

function enrichCheckOut(sections) {
  for (const section of sections) {
    Object.assign(section, {
      semanticKind: 'outStatus',
      displayTitle: 'Analysis Status / 分析状态',
      displayMode: 'rawCompact',
      editable: false,
      badges: ['Static analysis']
    });
  }
}

function enrichNumericOut(sections) {
  for (const section of sections) {
    if (section.kind !== 'table') {
      continue;
    }

    Object.assign(section, {
      semanticKind: 'outNumericMatrix',
      displayTitle: 'DNACM Numeric Output / DNACM 数值输出',
      displayColumns: Array.from({ length: getSectionWidth(section) }, (_, index) => `Value ${index + 1}`),
      stickyColumns: [0],
      defaultCollapsed: false,
      badges: makeBadges(section, ['矩阵'])
    });
  }
}

function enrichMainOut(sections) {
  let currentConstruction = null;
  let pendingConstructionPrefix = [];
  const firstModelIndex = sections.findIndex((section) => isSoilConstantSection(section) || isNodeCoordinateSection(section) || isElementSection(section));

  for (let index = 0; index < sections.length; index += 1) {
    const section = sections[index];

    if (firstModelIndex === -1 || index < firstModelIndex) {
      applyConfigurationMetadata(section, index);
      continue;
    }

    const waterInfo = getWaterElementInfo(section);
    if (waterInfo) {
      applyWaterElementMetadata(section, waterInfo);
      continue;
    }

    if (isNodeOptimizeSection(section) || isBeginIterationSection(section)) {
      pendingConstructionPrefix.push(section);
      continue;
    }

    const construction = getConstructionInfo(section);
    if (construction) {
      currentConstruction = construction;
      for (const pending of pendingConstructionPrefix) {
        applyConstructionPrefixMetadata(pending, construction);
      }
      pendingConstructionPrefix = [];
      applyConstructionHeaderMetadata(section, construction);
      continue;
    }

    if (isElementStressSection(section)) {
      applyElementStressMetadata(section, currentConstruction);
      continue;
    }

    if (isNodeDisplacementSection(section)) {
      applyNodeDisplacementMetadata(section, currentConstruction);
      continue;
    }

    if (isSoilConstantSection(section)) {
      applyModelGroup(section, {
        semanticKind: 'outSoilConstant',
        displayTitle: 'Soil Constants / 材料常数',
        displayColumns: makeSoilColumns(getSectionWidth(section)),
        stickyColumns: [0, 1],
        defaultCollapsed: false,
        badges: makeBadges(section, ['材料参数'])
      });
      continue;
    }

    if (isNodeCoordinateSection(section)) {
      applyModelGroup(section, {
        semanticKind: 'outNodeCoordinates',
        displayTitle: 'Node Coordinates / 节点坐标',
        displayColumns: makeOutNodeColumns(getSectionWidth(section)),
        hiddenColumns: getSectionWidth(section) > 5 ? [5] : undefined,
        stickyColumns: [0, 1],
        defaultCollapsed: true,
        columnTooltips: makeColumnTooltips(makeOutNodeColumns(getSectionWidth(section)), 'nodeCoordinates'),
        badges: makeBadges(section, [`${getSectionWidth(section)} 列`])
      });
      continue;
    }

    if (isElementSection(section)) {
      const columns = makeElementColumns(getSectionWidth(section));
      applyModelGroup(section, {
        semanticKind: 'outElements',
        displayTitle: 'Elements / 单元连接',
        displayColumns: columns,
        stickyColumns: [0, 1],
        defaultCollapsed: true,
        columnTooltips: makeColumnTooltips(columns, 'elements'),
        badges: makeBadges(section, ['-1 为填充位'])
      });
      continue;
    }

    if (isBoundaryConditionSection(section)) {
      const columns = makeBoundaryColumns(getSectionWidth(section));
      applyModelGroup(section, {
        semanticKind: 'outBoundaryCondition',
        displayTitle: 'Boundary Conditions / 边界条件',
        displayColumns: columns,
        stickyColumns: [0],
        defaultCollapsed: true,
        columnTooltips: makeColumnTooltips(columns, 'displacementBoundary'),
        badges: makeBadges(section, ['边界条件'])
      });
      continue;
    }

    if (section.kind === 'raw') {
      Object.assign(section, {
        displayMode: 'rawCompact',
        badges: makeBadges(section)
      });
    }
  }
}

function applyConfigurationMetadata(section, index) {
  const titles = [
    'Control Parameters / 控制参数',
    'Iteration and Stability / 迭代与稳定参数',
    'Special Structure Flags / 特殊结构开关',
    'Model Counts / 模型规模统计',
    'Solver Parameters / 求解器参数',
    'Stage Schedule / 施工阶段表'
  ];

  Object.assign(section, {
    semanticKind: index < 6 ? 'outConfiguration' : 'outStageScheduleFragment',
    displayTitle: titles[index] || 'Stage Schedule Continuation / 阶段表续行',
    displayMode: section.kind === 'table' && section.rowCount === 1 ? 'keyValue' : section.displayMode,
    groupId: 'out-configuration',
    groupTitle: 'Run Configuration Echo / 计算配置回显',
    groupKind: 'outConfiguration',
    groupDefaultCollapsed: false,
    parameterTooltips: section.kind === 'table' ? makeParameterTooltips(section.columns || [], 'outConfiguration') : undefined,
    columnTooltips: section.kind === 'table' ? makeColumnTooltips(section.columns || [], 'stageSchedule') : undefined,
    badges: makeBadges(section, index < 6 ? ['配置回显'] : ['阶段数据'])
  });
}

function applyModelGroup(section, metadata) {
  Object.assign(section, {
    groupId: 'out-model-definition',
    groupTitle: 'Model Definition / 模型定义回显',
    groupKind: 'outModel',
    groupDefaultCollapsed: false,
    ...metadata
  });
}

function applyWaterElementMetadata(section, info) {
  const columns = makeWaterElementColumns(getSectionWidth(section));
  Object.assign(section, {
    semanticKind: info.direction === 'UP' ? 'outWaterElementUp' : 'outWaterElementDown',
    displayTitle: info.direction === 'UP' ? 'Upstream Water Elements / 上游水面单元' : 'Downstream Water Elements / 下游水面单元',
    displayColumns: columns,
    groupId: `out-water-stage-${info.stage}`,
    groupTitle: `Water Elements ${info.stage} / 第 ${info.stage} 组水面单元`,
    groupKind: 'outWater',
    groupDefaultCollapsed: info.stage > 1,
    stickyColumns: [0],
    dimmedColumns: columns.length > 4 ? [4] : undefined,
    columnTooltips: makeColumnTooltips(columns, info.direction === 'UP' ? 'waterSurfaceUp' : 'waterSurfaceDown'),
    badges: makeBadges(section, [info.direction === 'UP' ? `UP ${info.stage}` : `DOWN ${info.stage}`, '-1 为填充位'])
  });
}

function applyConstructionPrefixMetadata(section, construction) {
  Object.assign(section, constructionGroup(construction), {
    semanticKind: isNodeOptimizeSection(section) ? 'outNodeOptimize' : 'outIterationStatus',
    displayTitle: isNodeOptimizeSection(section) ? 'Node Optimize Selected / 节点优化信息' : 'Iteration Begin / 迭代开始',
    displayMode: section.kind === 'raw' ? 'rawCompact' : section.displayMode,
    badges: makeBadges(section, [`Construction ${construction.number}`])
  });
}

function applyConstructionHeaderMetadata(section, construction) {
  Object.assign(section, constructionGroup(construction), {
    semanticKind: 'outConstructionHeader',
    displayTitle: `Construction ${construction.number} / 施工阶段 ${construction.number}`,
    displayMode: 'keyValue',
    defaultCollapsed: false,
    badges: makeBadges(section, [`TOTAL TIME ${construction.time} days`])
  });
}

function applyElementStressMetadata(section, construction) {
  const columns = makeElementStressColumns(getSectionWidth(section));
  Object.assign(section, construction ? constructionGroup(construction) : {}, {
    semanticKind: 'outElementStress',
    displayTitle: 'Element Stress Results / 单元应力结果',
    displayColumns: columns,
    stickyColumns: [0],
    defaultCollapsed: true,
    columnTooltips: makeOutStressTooltips(columns),
    badges: makeBadges(section, ['应力结果'])
  });
}

function applyNodeDisplacementMetadata(section, construction) {
  const columns = makeNodeDisplacementColumns(getSectionWidth(section));
  Object.assign(section, construction ? constructionGroup(construction) : {}, {
    semanticKind: 'outNodeDisplacement',
    displayTitle: 'Node Displacement / 节点位移',
    displayColumns: columns,
    stickyColumns: [0],
    defaultCollapsed: true,
    columnTooltips: makeNodeDisplacementTooltips(columns),
    badges: makeBadges(section, ['位移结果'])
  });
}

function constructionGroup(construction) {
  return {
    groupId: `out-construction-${construction.number}`,
    groupTitle: `Construction ${construction.number} / TOTAL TIME ${construction.time} days`,
    groupKind: 'outConstruction',
    groupDefaultCollapsed: construction.number > 1
  };
}

function getConstructionInfo(section) {
  if (section.kind !== 'table' || !section.rows || !section.rows[0]) {
    return null;
  }

  const values = section.rows[0].values.map((value) => String(value || '').trim());
  if (!/^CONSTRUCTION$/i.test(values[0] || '') || !/^TOTAL TIME\(DAYS\)$/i.test(values[2] || '')) {
    return null;
  }

  const number = Number(values[1]);
  return {
    number: Number.isFinite(number) ? number : 0,
    time: values[3] || ''
  };
}

function getWaterElementInfo(section) {
  const text = getSectionHeaderText(section).replace(/\*/g, ' ');
  const match = text.match(/WATER\s*--\s*ELEMENT\s*--\s*(UP|DOWN)\s*,?\s*(\d+)/i);
  if (!match) {
    return null;
  }

  return {
    direction: match[1].toUpperCase(),
    stage: Number(match[2])
  };
}

function isSoilConstantSection(section) {
  return /SOIL-CONSTANT/i.test(getSectionHeaderText(section));
}

function isNodeCoordinateSection(section) {
  return /SN\s+Name\s+and\s+Coordinates\s+of\s+Nodes/i.test(getSectionHeaderText(section));
}

function isElementSection(section) {
  return /Name\s+Type\s+Nodes\s+and\s+Material\s+of\s+Elements/i.test(getSectionHeaderText(section));
}

function isBoundaryConditionSection(section) {
  return /BOUNDARY-CONDITION/i.test(getSectionHeaderText(section));
}

function isNodeOptimizeSection(section) {
  return section.kind === 'table' && /NODE\s+OPTIMIZE\s+SELECTED/i.test(getSectionHeaderText(section));
}

function isBeginIterationSection(section) {
  return section.kind === 'raw' && /^\s*BEGIN:\s*iTcv=/i.test(section.rawText || '');
}

function isElementStressSection(section) {
  return section.kind === 'table'
    && /^ELEM$/i.test(section.columns?.[0] || '')
    && section.columns.includes('SX')
    && section.columns.includes('MODULUS');
}

function isNodeDisplacementSection(section) {
  return section.kind === 'table'
    && /^NODE$/i.test(section.columns?.[0] || '')
    && /DISPLACEMENT/i.test(section.columns?.[1] || '');
}

function getSectionHeaderText(section) {
  const parts = [];
  if (section.title) parts.push(section.title);
  if (section.subtitle) parts.push(section.subtitle);
  if (section.sourceHeaderLine) parts.push(section.sourceHeaderLine);
  if (Array.isArray(section.columns)) parts.push(section.columns.join(' '));
  if (section.kind === 'raw') parts.push(section.rawText || '');
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function getSectionWidth(section) {
  const columnWidth = section.columns ? section.columns.length : 0;
  const rowWidth = section.rows && section.rows.length
    ? Math.max(...section.rows.slice(0, 20).map((row) => row.values.length))
    : 0;
  return Math.max(columnWidth, rowWidth, 1);
}

function makeBadges(section, extras = []) {
  const badges = [];
  if (section.kind === 'table') {
    badges.push(`${section.rowCount} 行`);
    badges.push(`${getSectionWidth(section)} 列`);
  }
  badges.push(...extras);
  return badges.filter((badge, index) => badge && badges.indexOf(badge) === index);
}

function makeSoilColumns(width) {
  return Array.from({ length: width }, (_, index) => {
    if (index === 0) return 'Material';
    if (index === 1) return 'Model / Label';
    return `C${index - 1}`;
  });
}

function makeOutNodeColumns(width) {
  const base = ['SN', 'Node', 'X', 'Y', 'Z', 'Unused'];
  return Array.from({ length: width }, (_, index) => base[index] || `Value ${index + 1}`);
}

function makeElementColumns(width) {
  if (width >= 23) {
    return [
      'Element',
      'Type',
      ...Array.from({ length: width - 3 }, (_, index) => `Node ${index + 1}`),
      'Material'
    ];
  }
  return Array.from({ length: width }, (_, index) => index === 0 ? 'Element' : `Value ${index}`);
}

function makeBoundaryColumns(width) {
  const base = ['Node', 'Fix X', 'Fix Y', 'Fix Z', 'Value X', 'Value Y', 'Value Z'];
  return Array.from({ length: width }, (_, index) => base[index] || `Value ${index + 1}`);
}

function makeWaterElementColumns(width) {
  const base = ['Element', 'Node 1', 'Node 2', 'Node 3', 'Pad'];
  return Array.from({ length: width }, (_, index) => base[index] || `Value ${index + 1}`);
}

function makeElementStressColumns(width) {
  const base = ['ELEM', 'SX', 'SY', 'SZ', 'SXY', 'SYZ', 'SZX', 'PS1', 'PS2', 'PS3', 'SL'];
  return Array.from({ length: width }, (_, index) => base[index] || `MODULUS ${index - base.length + 1}`);
}

function makeNodeDisplacementColumns(width) {
  const base = ['NODE', 'UX', 'UY', 'UZ', 'WAT-HEAD'];
  return Array.from({ length: width }, (_, index) => base[index] || `Value ${index + 1}`);
}

function makeOutStressTooltips(columns) {
  const meanings = {
    ELEM: '单元编号。',
    SX: 'X 方向正应力。',
    SY: 'Y 方向正应力。',
    SZ: 'Z 方向正应力。',
    SXY: 'XY 面剪应力。',
    SYZ: 'YZ 面剪应力。',
    SZX: 'ZX 面剪应力。',
    PS1: '第一主应力。',
    PS2: '第二主应力。',
    PS3: '第三主应力。',
    SL: '应力水平或安全相关输出量。'
  };
  return columns.map((column) => ({
    name: column,
    variable: column,
    meaning: meanings[column] || '材料模量或模型相关输出分量。'
  }));
}

function makeNodeDisplacementTooltips(columns) {
  const meanings = {
    NODE: '节点编号。',
    UX: 'X 方向位移。',
    UY: 'Y 方向位移。',
    UZ: 'Z 方向位移。',
    'WAT-HEAD': '水头或水压力相关输出。'
  };
  return columns.map((column) => ({
    name: column,
    variable: column,
    meaning: meanings[column] || '节点结果输出值。'
  }));
}

module.exports = {
  enrichOutSections
};
