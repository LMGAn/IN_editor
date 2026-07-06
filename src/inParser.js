const PREVIEW_ROW_COUNT = 30;
const LOAD_BATCH_SIZE = 200;
const COLLAPSE_THRESHOLD = 100;
const {
  makeParameterTooltips,
  makeColumnTooltips,
  makeSectionTooltip,
  makeCellTooltipHints
} = require('./inTooltipDefinitions');
const { enrichOutSections } = require('./outPreviewMetadata');

function parseInDocument(text, options = {}) {
  const lines = text.split(/\r?\n/);
  const blocks = splitIntoBlocks(lines);
  const sections = [];

  for (const block of blocks) {
    const logicalBlocks = splitLogicalBlocks(block);

    for (const logicalBlock of logicalBlocks) {
      const classification = classifyBlock(logicalBlock);

      if (classification.kind === 'raw') {
        sections.push(buildRawSection(logicalBlock, sections.length));
        continue;
      }

      sections.push(buildTableSection(logicalBlock, classification, sections.length));
    }
  }

  let documentKind = options.format || 'generic';
  if (options.format === 'in') {
    enrichFixedInSections(sections, lines);
    documentKind = 'in';
  } else if (options.format === 'out') {
    documentKind = enrichOutSections(sections, lines, options) || 'out';
  }

  return {
    totalLines: lines.length,
    documentKind,
    sections
  };
}

function splitIntoBlocks(lines) {
  const blocks = [];
  let currentLines = [];
  let lineStart = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (line.trim() === '') {
      if (currentLines.length) {
        blocks.push({
          lines: currentLines,
          lineStart,
          lineEnd: index
        });
        currentLines = [];
      }
      continue;
    }

    if (!currentLines.length) {
      lineStart = index + 1;
    }

    currentLines.push(line);
  }

  if (currentLines.length) {
    blocks.push({
      lines: currentLines,
      lineStart,
      lineEnd: lines.length
    });
  }

  return blocks;
}

function classifyBlock(block) {
  const tags = block.lines.map(tagLine);

  const firstData = tags.findIndex((t) => t === 'data');
  const hasData = firstData !== -1;
  if (!hasData) {
    return { kind: 'raw' };
  }

  const dataRatio = tags.filter((t) => t === 'data').length / tags.length;

  // Pure data block
  if (firstData === 0 && dataRatio >= 0.95) {
    return {
      kind: 'table',
      title: '',
      sourceTitleLine: '',
      descriptor: '',
      sourceDescriptorLine: '',
      headerTokens: null,
      sourceHeaderLine: '',
      hasHeaderRow: false,
      dataStart: 0
    };
  }

  // First line is text, rest is data -> text line as header
  if (firstData === 1) {
    if (looksLikeFormulaDescriptorText(block.lines[0].trim())) {
      return {
        kind: 'table',
        title: '',
        sourceTitleLine: '',
        descriptor: block.lines[0].trim(),
        sourceDescriptorLine: block.lines[0],
        headerTokens: null,
        sourceHeaderLine: '',
        hasHeaderRow: false,
        dataStart: 1
      };
    }
    return {
      kind: 'table',
      title: '',
      sourceTitleLine: '',
      descriptor: '',
      sourceDescriptorLine: '',
      headerTokens: tokenizeHeaderLine(block.lines[0]),
      sourceHeaderLine: block.lines[0],
      hasHeaderRow: true,
      dataStart: 1
    };
  }

  // First two lines are text, rest is data -> title + header/descriptor
  if (firstData === 2) {
    if (looksLikeFormulaDescriptorText(block.lines[1].trim())) {
      return {
        kind: 'table',
        title: block.lines[0].trim(),
        sourceTitleLine: block.lines[0],
        descriptor: block.lines[1].trim(),
        sourceDescriptorLine: block.lines[1],
        headerTokens: null,
        sourceHeaderLine: '',
        hasHeaderRow: false,
        dataStart: 2
      };
    }
    return {
      kind: 'table',
      title: block.lines[0].trim(),
      sourceTitleLine: block.lines[0],
      descriptor: '',
      sourceDescriptorLine: '',
      headerTokens: tokenizeHeaderLine(block.lines[1]),
      sourceHeaderLine: block.lines[1],
      hasHeaderRow: true,
      dataStart: 2
    };
  }

  return { kind: 'raw' };
}

function buildTableSection(block, classification, index) {
  const title = classification.title || `Section ${index + 1}`;

  const sourceRows = block.lines
    .slice(classification.dataStart)
    .map((line, rowIndex) => buildSourceRow(line, block.lineStart + classification.dataStart + rowIndex))
    .filter((row) => row.tokens.length);

  let headerTokens = classification.headerTokens ? classification.headerTokens.slice() : null;
  let workingRows = sourceRows.map((row) => ({
    ...row,
    tokens: row.tokens.slice()
  }));

  if (headerTokens) {
    const aligned = alignHeaderAndRows(headerTokens, workingRows.map((row) => row.tokens));
    headerTokens = aligned.headerTokens;
    workingRows = workingRows.map((row, rowIndex) => ({
      ...row,
      tokens: aligned.rows[rowIndex]
    }));
  }

  const width = getTargetWidth(workingRows.map((row) => row.tokens), headerTokens);
  const columns = normalizeColumns(headerTokens, width, workingRows[0] ? workingRows[0].tokens : []);
  const rows = workingRows.map((row) => buildRowModel(row, width));

  return {
    id: `section-${index + 1}`,
    kind: 'table',
    title,
    breadcrumbs: [],
    subtitle: classification.descriptor,
    lineStart: block.lineStart,
    lineEnd: block.lineEnd,
    sourceLineStart: block.lineStart,
    sourceLineEnd: block.lineEnd,
    collapsed: rows.length > COLLAPSE_THRESHOLD,
    rowCount: rows.length,
    columns,
    rows,
    hasHeaderRow: classification.hasHeaderRow,
    sourceTitleLine: classification.sourceTitleLine,
    sourceDescriptorLine: classification.sourceDescriptorLine,
    sourceHeaderLine: classification.sourceHeaderLine,
    preferredDelimiter: detectPreferredDelimiter(block.lines),
    editable: true
  };
}

function buildRawSection(block, index) {
  return {
    id: `section-${index + 1}`,
    kind: 'raw',
    title: `Section ${index + 1}`,
    breadcrumbs: [],
    subtitle: '',
    lineStart: block.lineStart,
    lineEnd: block.lineEnd,
    sourceLineStart: block.lineStart,
    sourceLineEnd: block.lineEnd,
    collapsed: false,
    rowCount: 0,
    rawText: block.lines.join('\n')
  };
}

function splitLogicalBlocks(block) {
  const logicalBlocks = [];
  let currentLines = [];
  let currentLineStart = block.lineStart;
  let previousTag = null;
  let previousTokenCount = 0;

  for (let index = 0; index < block.lines.length; index += 1) {
    const line = block.lines[index];
    const tag = tagLine(line);
    const tokenCount = tag !== 'blank' ? tokenizeLine(line.trim()).length : 0;
    const absoluteLine = block.lineStart + index;

    if (!currentLines.length) {
      currentLines.push(line);
      currentLineStart = absoluteLine;
      previousTag = tag;
      previousTokenCount = tokenCount;
      continue;
    }

    let split = false;

    // data -> text: new section header
    if (currentLines.length >= 2 && previousTag === 'data' && tag === 'text') {
      split = true;
    }
    // data token count changes
    if (currentLines.length >= 2 && previousTag === 'data' && tag === 'data' && previousTokenCount >= 2 && tokenCount >= 2 && previousTokenCount !== tokenCount) {
      split = true;
    }
    // text -> text boundary (e.g., title line then header line both text)
    if (currentLines.length >= 2 && previousTag === 'text' && tag === 'text' && previousTokenCount >= 2 && tokenCount >= 2 && Math.abs(previousTokenCount - tokenCount) >= 3) {
      split = true;
    }

    if (split) {
      logicalBlocks.push({
        lines: currentLines,
        lineStart: currentLineStart,
        lineEnd: absoluteLine - 1
      });
      currentLines = [line];
      currentLineStart = absoluteLine;
    } else {
      currentLines.push(line);
    }

    previousTag = tag;
    previousTokenCount = tokenCount;
  }

  if (currentLines.length) {
    logicalBlocks.push({
      lines: currentLines,
      lineStart: currentLineStart,
      lineEnd: currentLineStart + currentLines.length - 1
    });
  }

  return logicalBlocks;
}

function buildSourceRow(line, sourceLineNumber) {
  const tokens = tokenizeLine(line);
  const ranges = tokenizeLineWithRanges(line, tokens);

  return {
    sourceLineNumber,
    sourceLineText: line,
    tokens,
    tokenRanges: ranges
  };
}

function buildRowModel(sourceRow, width) {
  const values = normalizeRow(sourceRow.tokens, width);
  const editableMask = Array.from({ length: width }, () => true);

  return {
    values,
    editableMask,
    sourceLineNumber: sourceRow.sourceLineNumber,
    sourceLineText: sourceRow.sourceLineText,
    sourceTokenCount: sourceRow.tokens.length,
    tokenRanges: sourceRow.tokenRanges
  };
}

function tokenizeLine(line) {
  const trimmed = line.trim();

  if (!trimmed) {
    return [];
  }

  let tokens = trimmed
    .split(/\t+|\s{2,}/)
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.length <= 1) {
    tokens = trimmed.split(/\s+/).filter(Boolean);
  }

  return tokens;
}

function tokenizeHeaderLine(line) {
  const trimmed = line.trim();

  if (!trimmed) {
    return [];
  }

  if (looksLikeFormulaDescriptorText(trimmed)) {
    return [trimmed];
  }

  return trimmed
    .split(/(?:\s*,\s*|\s+)/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function looksLikeFormulaDescriptorText(text) {
  return /\([^)]*[A-Za-z][^)]*\)/.test(text) && /=/.test(text);
}

function tokenizeLineWithRanges(line, tokens) {
  const ranges = [];
  let searchStart = 0;

  for (const token of tokens) {
    const index = line.indexOf(token, searchStart);

    if (index === -1) {
      ranges.push({
        text: token,
        startChar: null,
        endChar: null
      });
      continue;
    }

    ranges.push({
      text: token,
      startChar: index,
      endChar: index + token.length
    });
    searchStart = index + token.length;
  }

  return ranges;
}

function tagLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return 'blank';
  const tokens = tokenizeLine(trimmed);
  if (tokens.length === 0) return 'blank';
  const numericCount = tokens.filter((t) => isNumericLike(t)).length;
  return numericCount >= tokens.length * 0.5 ? 'data' : 'text';
}

function getTargetWidth(rows, headerTokens) {
  const counts = rows.slice(0, 20).map((row) => row.length).filter(Boolean);
  const frequencies = new Map();

  for (const count of counts) {
    frequencies.set(count, (frequencies.get(count) || 0) + 1);
  }

  let bestWidth = headerTokens ? headerTokens.length : 0;
  let bestScore = -1;

  for (const [count, score] of frequencies.entries()) {
    if (score > bestScore || (score === bestScore && count > bestWidth)) {
      bestWidth = count;
      bestScore = score;
    }
  }

  return Math.max(bestWidth, headerTokens ? headerTokens.length : 0, counts[0] || 1);
}

function normalizeColumns(headerTokens, width, sampleRow) {
  let columns = headerTokens ? headerTokens.slice(0, width) : inferColumns(sampleRow, width);

  while (columns.length < width) {
    columns.push(`Col ${columns.length + 1}`);
  }

  return columns.map((column, index) => column || `Col ${index + 1}`);
}

function alignHeaderAndRows(headerTokens, rows) {
  if (!headerTokens.length || !rows.length) {
    return { headerTokens, rows };
  }

  const sampleWidth = getTargetWidth(rows);
  const normalizedHeader = expandCompactTokens(headerTokens, sampleWidth);
  const normalizedRows = rows.map((row) => expandCompactTokens(row, normalizedHeader.length));

  return {
    headerTokens: normalizedHeader,
    rows: normalizedRows
  };
}

function expandCompactTokens(tokens, targetWidth) {
  if (!tokens.length || tokens.length >= targetWidth) {
    return tokens;
  }

  const expanded = [];

  for (const token of tokens) {
    if (expanded.length >= targetWidth) {
      expanded.push(token);
      continue;
    }

    const remainingTarget = targetWidth - expanded.length;
    const compactParts = token.split(/\s+/).filter(Boolean);

    if (compactParts.length > 1 && compactParts.length <= remainingTarget) {
      expanded.push(...compactParts);
      continue;
    }

    expanded.push(token);
  }

  return expanded;
}

function inferColumns(sampleRow, width) {
  if (sampleRow.length && isIntegerLike(sampleRow[0]) && width > 1) {
    return ['Index'].concat(
      Array.from({ length: width - 1 }, (_, index) => `Value ${index + 1}`)
    );
  }

  return Array.from({ length: width }, (_, index) => `Value ${index + 1}`);
}

function normalizeRow(row, width) {
  const normalized = row.slice(0, width);

  while (normalized.length < width) {
    normalized.push('');
  }

  return normalized;
}

function detectPreferredDelimiter() {
  return '  ';
}

function enrichFixedInSections(sections) {
  let currentStage = null;
  let terminalWetting = false;

  for (const section of sections) {
    const stageNumber = parseStageNumber(section);

    if (stageNumber !== null) {
      currentStage = stageNumber;
      terminalWetting = false;
      applyStageHeaderMetadata(section, stageNumber);
      continue;
    }

    if (isTerminalWettingStart(section)) {
      currentStage = null;
      terminalWetting = true;
      applyTerminalWettingMetadata(section);
      continue;
    }

    if (terminalWetting) {
      applyTerminalWettingMetadata(section);
      continue;
    }

    if (currentStage !== null) {
      applyStageSectionMetadata(section, currentStage);
      continue;
    }

    applyTopLevelFixedInMetadata(section);
  }
}

function applyTopLevelFixedInMetadata(section) {
  if (isGlobalSettingsSection(section)) {
    Object.assign(section, {
      semanticKind: 'globalSettings',
      groupId: 'global-settings',
      groupTitle: 'Global Settings / 全局参数',
      groupKind: 'global',
      displayTitle: getCompactTitle(section.columns, 'Global Settings / 全局参数'),
      displayMode: 'keyValue',
      defaultCollapsed: false,
      badges: makeBadges(section, [`${section.columns.length} 项`]),
      parameterTooltips: makeParameterTooltips(section.columns, 'globalSettings')
    });
    return;
  }

  if (isSolverSettingsSection(section)) {
    Object.assign(section, {
      semanticKind: 'solverSettings',
      displayTitle: 'Solver Settings / 求解器设置',
      displayMode: 'keyValue',
      defaultCollapsed: false,
      badges: makeBadges(section, [`${section.columns.length} 项`]),
      parameterTooltips: makeParameterTooltips(section.columns, 'solverSettings')
    });
    return;
  }

  if (isStageScheduleSection(section)) {
    Object.assign(section, {
      semanticKind: 'stageSchedule',
      displayTitle: 'Stage Schedule / 阶段调度',
      displaySubtitle: '各阶段新增单元、边界、步长、水位等控制参数',
      stickyColumns: [0],
      defaultCollapsed: false,
      badges: makeBadges(section, [`${section.columns.length} 列`]),
      columnTooltips: makeColumnTooltips(section.columns, 'stageSchedule')
    });
    return;
  }

  if (isMaterialSection(section)) {
    Object.assign(section, {
      semanticKind: 'materials',
      displayTitle: 'Material Parameters / 材料参数',
      stickyColumns: [0, 1],
      defaultCollapsed: false,
      badges: makeBadges(section, [`${section.columns.length} 参数`]),
      columnTooltips: makeColumnTooltips(section.columns, 'materials'),
      cellTooltipHints: makeCellTooltipHints('materials')
    });
    return;
  }

  if (isNodeCoordinateSection(section)) {
    Object.assign(section, {
      semanticKind: 'nodeCoordinates',
      displayTitle: 'Node Coordinates / 节点坐标',
      displaySubtitle: section.subtitle,
      displayColumns: section.columns.length === 4 ? ['Node', 'X', 'Y', 'Z'] : null,
      stickyColumns: [0],
      defaultCollapsed: true,
      badges: makeBadges(section, [`${section.columns.length} 列`]),
      columnTooltips: makeColumnTooltips(section.columns.length === 4 ? ['Node', 'X', 'Y', 'Z'] : section.columns, 'nodeCoordinates')
    });
    return;
  }

  if (isElementConnectivitySection(section)) {
    Object.assign(section, {
      semanticKind: 'elements',
      displayTitle: 'Elements / 单元连接',
      displaySubtitle: section.subtitle,
      displayColumns: makeElementColumns(section.columns.length),
      stickyColumns: [0, 1],
      defaultCollapsed: true,
      badges: makeBadges(section, [`${section.columns.length} 列`, '-1 为填充位']),
      columnTooltips: makeColumnTooltips(makeElementColumns(section.columns.length) || section.columns, 'elements')
    });
    return;
  }

  if (isOutputNamesSection(section, 'nodes')) {
    Object.assign(section, {
      semanticKind: 'outputNodes',
      displayTitle: 'Names of Out nodes',
      displayMode: 'keyValue',
      badges: makeBadges(section, ['输出设置']),
      sectionTooltip: makeSectionTooltip('outputNodes'),
      parameterTooltips: makeParameterTooltips(section.columns, 'outputNodes')
    });
    return;
  }

  if (isOutputNamesSection(section, 'elements')) {
    Object.assign(section, {
      semanticKind: 'outputElements',
      displayTitle: 'Names of Out Elements',
      displayMode: 'keyValue',
      badges: makeBadges(section, ['输出设置']),
      sectionTooltip: makeSectionTooltip('outputElements'),
      parameterTooltips: makeParameterTooltips(section.columns, 'outputElements')
    });
  }
}

function applyStageHeaderMetadata(section, stageNumber) {
  Object.assign(section, makeStageGroupMetadata(stageNumber), {
    semanticKind: 'stageHeader',
    displayTitle: `Stage ${stageNumber} / 第 ${stageNumber} 阶段`,
    displaySubtitle: '阶段材料和网格数据块',
    displayMode: 'rawCompact',
    defaultCollapsed: true,
    groupDefaultCollapsed: stageNumber > 1,
    badges: makeBadges(section, [`Stage ${stageNumber}`])
  });
}

function applyStageSectionMetadata(section, stageNumber) {
  const base = makeStageGroupMetadata(stageNumber);
  const rawText = getRawText(section);

  if (section.kind === 'raw' && /Displacement Boundary/i.test(rawText) && /Pore Water Pressure Boundary/i.test(rawText)) {
    Object.assign(section, base, {
      semanticKind: 'emptyStageBoundaries',
      displayTitle: 'Boundary Conditions / 边界条件',
      displayMode: 'rawCompact',
      emptyState: '本阶段无位移边界和孔压边界数据。',
      badges: makeBadges(section, ['空边界'])
    });
    return;
  }

  if (section.kind === 'raw' && /Pore Water Pressure Boundary/i.test(rawText)) {
    Object.assign(section, base, {
      semanticKind: 'poreWaterPressureBoundary',
      displayTitle: 'Pore Water Pressure Boundary / 孔压边界',
      displayMode: 'rawCompact',
      emptyState: '本阶段无孔压边界数据。',
      badges: makeBadges(section, ['空'])
    });
    return;
  }

  if (isStageDisplacementSection(section)) {
    const displayColumns = ['Node', 'Flag 1', 'Flag 2', 'Flag 3', 'Flag 4', 'Value X', 'Value Y', 'Boundary Type'];
    Object.assign(section, base, {
      semanticKind: 'displacementBoundary',
      displayTitle: 'Displacement Boundary / 位移边界',
      displayColumns,
      stickyColumns: [0],
      defaultCollapsed: section.rowCount > 100,
      badges: makeBadges(section, [`${section.columns.length} 列`]),
      columnTooltips: makeColumnTooltips(displayColumns, 'displacementBoundary')
    });
    return;
  }

  if (isIuhSection(section)) {
    const displayColumns = makeWaterSurfaceColumns(section.columns.length);
    Object.assign(section, base, {
      semanticKind: 'waterSurfaceUp',
      displayTitle: 'Water Surface Information / 水面信息 — IUH',
      displaySubtitle: section.subtitle,
      displayColumns,
      stickyColumns: [0, 1],
      dimmedColumns: [6, 7, 8, 9],
      defaultCollapsed: false,
      badges: makeBadges(section, ['-1 为填充位']),
      columnTooltips: makeColumnTooltips(displayColumns || section.columns, 'waterSurfaceUp')
    });
    return;
  }

  if (isIdhSection(section)) {
    const displayColumns = makeWaterSurfaceColumns(section.columns.length);
    Object.assign(section, base, {
      semanticKind: 'waterSurfaceDown',
      displayTitle: 'Water Surface Information / 水面信息 — IDH',
      displaySubtitle: section.subtitle,
      displayColumns,
      stickyColumns: [0, 1],
      dimmedColumns: [6, 7, 8, 9],
      defaultCollapsed: false,
      badges: makeBadges(section, ['-1 为填充位']),
      columnTooltips: makeColumnTooltips(displayColumns || section.columns, 'waterSurfaceDown')
    });
    return;
  }

  Object.assign(section, base, {
    badges: makeBadges(section)
  });
}

function applyTerminalWettingMetadata(section) {
  const rawText = getRawText(section);
  Object.assign(section, {
    semanticKind: 'terminalWetting',
    groupId: 'terminal-wetting',
    groupTitle: 'wetting',
    groupKind: 'terminal',
    displayTitle: /wetting/i.test(rawText) ? 'wetting' : '(CP(I,J),I=1,9),J=1,NUM',
    displayMode: 'rawCompact',
    defaultCollapsed: false,
    badges: makeBadges(section),
    sectionTooltip: makeSectionTooltip(/CP\(I,J\)/i.test(rawText) ? 'creepParameters' : 'wetting')
  });
}

function makeStageGroupMetadata(stageNumber) {
  return {
    groupId: `stage-${stageNumber}`,
    groupTitle: `Stage ${stageNumber} / 第 ${stageNumber} 阶段`,
    groupKind: 'stage',
    stageNumber,
    groupDefaultCollapsed: stageNumber > 1
  };
}

function isGlobalSettingsSection(section) {
  return section.kind === 'table' && section.rowCount === 1 && section.lineEnd <= 16;
}

function isSolverSettingsSection(section) {
  return section.kind === 'table' && /Preconditioned iterative method set/i.test(section.title || '');
}

function isStageScheduleSection(section) {
  return section.kind === 'table'
    && section.columns.length === 17
    && section.columns.includes('iNdOptAll')
    && section.columns.includes('StcDT')
    && section.columns.includes('StcCtr');
}

function isMaterialSection(section) {
  return section.kind === 'table'
    && /^PARAMETERS OF MATERIALS$/i.test(section.title || '')
    && section.columns.length >= 30;
}

function isNodeCoordinateSection(section) {
  return section.kind === 'table' && /COOR/i.test(section.subtitle || '') && section.columns.length >= 4;
}

function isElementConnectivitySection(section) {
  return section.kind === 'table' && /(EleTyp|IPE)/i.test(section.subtitle || '') && section.columns.length >= 3;
}

function isOutputNamesSection(section, type) {
  if (section.kind !== 'table') {
    return false;
  }
  const normalized = section.columns.join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return type === 'nodes'
    ? normalized === 'names of out nodes'
    : normalized === 'names of out elements';
}

function parseStageNumber(section) {
  const match = getRawText(section).match(/^\s*STAGE\s*=\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function isTerminalWettingStart(section) {
  return /^\s*wetting\s*$/i.test(getRawText(section));
}

function isStageDisplacementSection(section) {
  return section.kind === 'table'
    && section.columns.length === 8
    && /^Displacement$/i.test(section.columns[0] || '')
    && /^Boundary$/i.test(section.columns[1] || '');
}

function isIuhSection(section) {
  return section.kind === 'table' && /IUH/i.test(section.subtitle || '');
}

function isIdhSection(section) {
  return section.kind === 'table' && /IDH/i.test(section.subtitle || '');
}

function getRawText(section) {
  return section.kind === 'raw' ? section.rawText || '' : '';
}

function getCompactTitle(columns, fallback) {
  if (!columns || !columns.length) {
    return fallback;
  }
  return columns.slice(0, 4).join(' / ');
}

function makeBadges(section, extras = []) {
  const badges = [];

  if (section.kind === 'table') {
    badges.push(`${section.rowCount} 行`);
    badges.push(`${section.columns.length} 列`);
  }

  return uniqueBadges(badges.concat(extras));
}

function uniqueBadges(badges) {
  return badges.filter((badge, index) => badge && badges.indexOf(badge) === index);
}

function makeElementColumns(width) {
  if (width !== 23) {
    return null;
  }

  return [
    'Element',
    'Type',
    ...Array.from({ length: 20 }, (_, index) => `Node ${index + 1}`),
    'Material'
  ];
}

function makeWaterSurfaceColumns(width) {
  if (width !== 10) {
    return null;
  }

  return ['Code', 'Type', 'N1', 'N2', 'N3', 'N4', 'Pad 1', 'Pad 2', 'Pad 3', 'Pad 4'];
}

function cloneSection(section) {
  return {
    ...section,
    columns: section.columns.slice(),
    rows: section.rows.map((row) => ({
      ...row,
      values: row.values.slice(),
      editableMask: row.editableMask.slice(),
      tokenRanges: Array.isArray(row.tokenRanges)
        ? row.tokenRanges.map((range) => ({ ...range }))
        : []
    }))
  };
}

function editTableCell(section, rowIndex, columnIndex, value) {
  const draft = cloneSection(section);
  const normalizedValue = normalizeCellInput(value);

  assertTableRow(draft, rowIndex);
  assertColumnIndex(draft, columnIndex);

  draft.rows[rowIndex].values[columnIndex] = normalizedValue;
  draft.rows[rowIndex].editableMask[columnIndex] = true;
  draft.rowCount = draft.rows.length;
  return draft;
}

function serializeTableSection(section) {
  if (section.kind !== 'table') {
    throw new Error('只能序列化表格 section。');
  }

  const lines = [];
  const delimiter = section.preferredDelimiter || '  ';
  const rows = section.rows.map((row) => row.values.slice());
  const width = Math.max(section.columns.length, getTargetWidth(rows, section.hasHeaderRow ? section.columns : null));
  const normalizedColumns = normalizeColumns(section.hasHeaderRow ? section.columns : null, width, rows[0] || []);
  const normalizedRows = rows.map((row) => normalizeRow(row, width));
  const widths = computeColumnWidths(section.hasHeaderRow ? normalizedColumns : null, normalizedRows);

  if (section.sourceTitleLine) {
    lines.push(section.sourceTitleLine);
  }

  if (section.sourceDescriptorLine) {
    lines.push(section.sourceDescriptorLine);
  }

  if (section.hasHeaderRow) {
    lines.push(formatTableLine(normalizedColumns, widths, delimiter, true));
  }

  for (const row of normalizedRows) {
    lines.push(formatTableLine(row, widths, delimiter, false));
  }

  return lines.join('\n');
}

function computeColumnWidths(header, rows) {
  const width = header ? header.length : (rows[0] ? rows[0].length : 0);
  const widths = Array.from({ length: width }, () => 0);

  if (header) {
    for (let index = 0; index < header.length; index += 1) {
      widths[index] = Math.max(widths[index], String(header[index] || '').length);
    }
  }

  for (const row of rows) {
    for (let index = 0; index < row.length; index += 1) {
      widths[index] = Math.max(widths[index], String(row[index] || '').length);
    }
  }

  return widths;
}

function formatTableLine(values, widths, delimiter) {
  return values
    .map((value, index) => padCell(String(value || ''), widths[index]))
    .join(delimiter)
    .trimEnd();
}

function padCell(value, width) {
  if (value.length >= width) {
    return value;
  }

  return value.padEnd(width, ' ');
}

function normalizeCellInput(value) {
  const stringValue = String(value ?? '');

  if (/[\r\n\t]/.test(stringValue)) {
    throw new Error('单元格内容不能包含换行或制表符。');
  }

  return stringValue.trim();
}

function assertTableRow(section, rowIndex) {
  if (rowIndex < 0 || rowIndex >= section.rows.length) {
    throw new Error('目标行不存在。');
  }
}

function assertColumnIndex(section, columnIndex) {
  if (columnIndex < 0 || columnIndex >= section.columns.length) {
    throw new Error('目标列不存在。');
  }
}

function isNumericLike(token) {
  return /^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[EeDd][+-]?\d+)?$/i.test(token);
}

function isIntegerLike(token) {
  return /^[+-]?\d+$/.test(token);
}

module.exports = {
  PREVIEW_ROW_COUNT,
  LOAD_BATCH_SIZE,
  parseInDocument,
  splitIntoBlocks,
  tokenizeLine,
  tokenizeLineWithRanges,
  serializeTableSection,
  editTableCell
};
