(function () {
  'use strict';

  const CONFIG = typeof window !== 'undefined' && window.DASHBOARD_CONFIG ? window.DASHBOARD_CONFIG : { sampleDataUrl: 'data/sample_export.csv', columnOverrides: {} };

  const INCOME_PATTERNS = /income|revenue|earning|salary|wage|total.*income|household.*income/i;
  const EXPEND_PATTERNS = /expenditure|expense|spending|cost|total.*exp|household.*exp|food.*exp|consumption/i;
  const GROUP_PATTERNS = /region|district|area|stratum|urban|rural|province|state|cluster|enum|interviewer|household|gender|sex/i;
  const PROVINCE_PATTERNS = /province|^prov$|province_name/i;
  const HEADQUARTERS_PATTERNS = /headquarters|headquarter|^hq$|__hq__/i;
  const SUPERVISOR_PATTERNS = /supervisor|__supervisor__/i;
  const TEAM_PATTERNS = /__team__|team_id|team_name|^team$/i;
  const INTERVIEWER_PATTERNS = /interviewer|__interviewer__/i;
  const EA_PATTERNS = /^ea$|ea_code|enumeration.?area|ea_id|^cluster$/i;

  let data = [];
  let columns = [];
  let numericCols = [];
  let incomeCols = [];
  let expendCols = [];
  let groupCols = [];
  let provinceCol = '';
  let headquartersCol = '';
  let supervisorCol = '';
  let teamCol = '';
  let interviewerCol = '';
  let eaCol = '';
  let selectedIncome = [];
  let selectedExpend = [];
  let selectedGroup = '';

  function parseFile(text, filename) {
    const ext = (filename || '').toLowerCase().split('.').pop();
    const isTab = ext === 'tab' || ext === 'txt';
    const result = Papa.parse(text, {
      header: true,
      delimiter: isTab ? '\t' : undefined,
      skipEmptyLines: true,
    });
    if (result.errors.length && result.errors.some(e => e.type === 'Quotes')) {
      return Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
        delimiter: isTab ? '\t' : undefined,
      }).data;
    }
    return result.data;
  }

  function isNumeric(val) {
    if (val === '' || val == null) return false;
    const n = Number(val);
    return !Number.isNaN(n) && Number.isFinite(n);
  }

  function getNumericColumns(rows, cols) {
    const numeric = [];
    for (const col of cols) {
      const vals = rows.map(r => r[col]).filter(v => v !== '' && v != null);
      if (vals.length > 0 && vals.slice(0, Math.min(100, rows.length)).every(isNumeric)) {
        numeric.push(col);
      }
    }
    return numeric;
  }

  function columnsMatching(cols, regex) {
    return cols.filter(c => regex.test(String(c)));
  }

  function guessColumns(rows, cols) {
    const numeric = getNumericColumns(rows, cols);
    const income = columnsMatching(numeric, INCOME_PATTERNS);
    const expend = columnsMatching(numeric, EXPEND_PATTERNS);
    const group = columnsMatching(cols, GROUP_PATTERNS);
    const over = CONFIG.columnOverrides || {};
    const pick = (override, pattern) => {
      if (override && cols.includes(override)) return override;
      return cols.find(c => pattern.test(String(c))) || '';
    };
    const province = pick(over.province, PROVINCE_PATTERNS);
    const headquarters = pick(over.headquarters, HEADQUARTERS_PATTERNS);
    const supervisor = pick(over.supervisor, SUPERVISOR_PATTERNS);
    const team = pick(over.team, TEAM_PATTERNS);
    const interviewer = pick(over.interviewer, INTERVIEWER_PATTERNS);
    const ea = pick(over.ea, EA_PATTERNS);
    return { numeric, income, expend, group, province: province || '', headquarters: headquarters || '', supervisor: supervisor || '', team: team || '', interviewer: interviewer || '', ea: ea || '' };
  }

  function sumRow(row, colNames) {
    let s = 0;
    for (const c of colNames) {
      const v = row[c];
      if (v !== '' && v != null && !Number.isNaN(Number(v))) s += Number(v);
    }
    return s;
  }

  function loadSampleData() {
    const n = 500;
    const regions = ['North', 'South', 'East', 'West'];
    const urbanRural = ['Urban', 'Rural'];
    const provinces = ['Eastern', 'Central', 'Western', 'Northern', 'Southern'];
    const headquarters = ['HQ Central', 'HQ Regional'];
    const supervisors = ['Sup A', 'Sup B', 'Sup C', 'Sup D', 'Sup E'];
    const teams = ['Team 1', 'Team 2', 'Team 3', 'Team 4', 'Team 5'];
    const interviewers = ['Inv 1', 'Inv 2', 'Inv 3', 'Inv 4', 'Inv 5', 'Inv 6', 'Inv 7', 'Inv 8'];
    const eaCodes = ['EA001', 'EA002', 'EA003', 'EA004', 'EA005', 'EA006', 'EA007', 'EA008'];
    const rows = [];
    for (let i = 0; i < n; i++) {
      const lognorm = (mu, sigma) => {
        const u = Math.random();
        const v = Math.random();
        const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
        return Math.exp(mu + sigma * z);
      };
      rows.push({
        region: regions[Math.floor(Math.random() * regions.length)],
        urban_rural: urbanRural[Math.floor(Math.random() * urbanRural.length)],
        province: provinces[Math.floor(Math.random() * provinces.length)],
        headquarters: headquarters[Math.floor(Math.random() * headquarters.length)],
        supervisor: supervisors[Math.floor(Math.random() * supervisors.length)],
        team: teams[Math.floor(Math.random() * teams.length)],
        interviewer: interviewers[Math.floor(Math.random() * interviewers.length)],
        ea_code: eaCodes[Math.floor(Math.random() * eaCodes.length)],
        total_income: Math.round(lognorm(10, 0.8) * 100) / 100,
        total_expenditure: Math.round(lognorm(9.8, 0.85) * 100) / 100,
        food_expenditure: Math.round(lognorm(8.5, 0.7) * 100) / 100,
        non_food_expenditure: Math.round(lognorm(8.2, 0.9) * 100) / 100,
      });
    }
    return rows;
  }

  function setData(rows) {
    data = rows.filter(r => r && typeof r === 'object');
    if (data.length === 0) return;
    columns = Object.keys(data[0]);
    const guessed = guessColumns(data, columns);
    numericCols = guessed.numeric;
    incomeCols = guessed.income;
    expendCols = guessed.expend;
    groupCols = guessed.group;
    provinceCol = guessed.province;
    headquartersCol = guessed.headquarters;
    supervisorCol = guessed.supervisor;
    teamCol = guessed.team;
    interviewerCol = guessed.interviewer;
    eaCol = guessed.ea;
    selectedIncome = incomeCols.length ? [incomeCols[0]] : (numericCols.length ? [numericCols[0]] : []);
    selectedExpend = expendCols.length ? [expendCols[0]] : (numericCols.length > 1 ? [numericCols[1]] : []);
    selectedGroup = groupCols.length ? groupCols[0] : '';

    document.getElementById('columnSection').hidden = false;
    document.getElementById('emptyState').hidden = true;
    document.getElementById('dashboard').hidden = false;
    document.getElementById('recordCount').textContent = 'Total records: ' + data.length.toLocaleString();

    fillSelects();
    render();
  }

  function fillSelects() {
    const incomeSelect = document.getElementById('incomeSelect');
    const expendSelect = document.getElementById('expendSelect');
    const groupSelect = document.getElementById('groupSelect');

    incomeSelect.innerHTML = numericCols.map(c =>
      '<option value="' + escapeHtml(c) + '"' + (selectedIncome.includes(c) ? ' selected' : '') + '>' + escapeHtml(c) + '</option>'
    ).join('');
    expendSelect.innerHTML = numericCols.map(c =>
      '<option value="' + escapeHtml(c) + '"' + (selectedExpend.includes(c) ? ' selected' : '') + '>' + escapeHtml(c) + '</option>'
    ).join('');
    groupSelect.innerHTML = '<option value="">— None —</option>' + groupCols.map(c =>
      '<option value="' + escapeHtml(c) + '"' + (selectedGroup === c ? ' selected' : '') + '>' + escapeHtml(c) + '</option>'
    ).join('');
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function getSelected() {
    const incomeSelect = document.getElementById('incomeSelect');
    const expendSelect = document.getElementById('expendSelect');
    const groupSelect = document.getElementById('groupSelect');
    selectedIncome = Array.from(incomeSelect.selectedOptions).map(o => o.value);
    selectedExpend = Array.from(expendSelect.selectedOptions).map(o => o.value);
    selectedGroup = groupSelect.value || '';
  }

  function countByColumn(col) {
    const counts = {};
    data.forEach(r => {
      const k = String(r[col] ?? '').trim() || '(blank)';
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }

  function render() {
    getSelected();

    document.getElementById('surveyNationalTotal').textContent = data.length.toLocaleString();

    if (provinceCol) {
      document.getElementById('breakdownProvince').hidden = false;
      const byProv = countByColumn(provinceCol);
      const provLabels = Object.keys(byProv).sort();
      const provCounts = provLabels.map(k => byProv[k]);
      Plotly.newPlot('chartByProvince', [{
        type: 'bar',
        x: provLabels,
        y: provCounts,
        marker: { color: '#c4a35a' },
      }], { template: 'plotly_white', margin: { t: 20, b: 80, l: 50 }, xaxis: { tickangle: -45 }, yaxis: { title: 'Surveys' }, font: { family: 'DM Sans, sans-serif' } }, { responsive: true });
    } else {
      document.getElementById('breakdownProvince').hidden = true;
    }
    if (headquartersCol) {
      document.getElementById('breakdownHeadquarters').hidden = false;
      const byHQ = countByColumn(headquartersCol);
      const hqLabels = Object.keys(byHQ).sort();
      const hqCounts = hqLabels.map(k => byHQ[k]);
      Plotly.newPlot('chartByHeadquarters', [{
        type: 'bar',
        x: hqLabels,
        y: hqCounts,
        marker: { color: '#9a7b4f' },
      }], { template: 'plotly_white', margin: { t: 20, b: 80, l: 50 }, xaxis: { tickangle: -45 }, yaxis: { title: 'Surveys' }, font: { family: 'DM Sans, sans-serif' } }, { responsive: true });
    } else {
      document.getElementById('breakdownHeadquarters').hidden = true;
    }
    if (supervisorCol) {
      document.getElementById('breakdownSupervisor').hidden = false;
      const bySup = countByColumn(supervisorCol);
      const supLabels = Object.keys(bySup).sort();
      const supCounts = supLabels.map(k => bySup[k]);
      Plotly.newPlot('chartBySupervisor', [{
        type: 'bar',
        x: supLabels,
        y: supCounts,
        marker: { color: '#6b8e8e' },
      }], { template: 'plotly_white', margin: { t: 20, b: 80, l: 50 }, xaxis: { tickangle: -45 }, yaxis: { title: 'Surveys' }, font: { family: 'DM Sans, sans-serif' } }, { responsive: true });
    } else {
      document.getElementById('breakdownSupervisor').hidden = true;
    }
    if (teamCol) {
      document.getElementById('breakdownTeam').hidden = false;
      const byTeam = countByColumn(teamCol);
      const teamLabels = Object.keys(byTeam).sort();
      const teamCounts = teamLabels.map(k => byTeam[k]);
      Plotly.newPlot('chartByTeam', [{
        type: 'bar',
        x: teamLabels,
        y: teamCounts,
        marker: { color: '#7a9e9e' },
      }], { template: 'plotly_white', margin: { t: 20, b: 80, l: 50 }, xaxis: { tickangle: -45 }, yaxis: { title: 'Surveys' }, font: { family: 'DM Sans, sans-serif' } }, { responsive: true });
    } else {
      document.getElementById('breakdownTeam').hidden = true;
    }
    if (interviewerCol) {
      document.getElementById('breakdownInterviewer').hidden = false;
      const byInv = countByColumn(interviewerCol);
      const invLabels = Object.keys(byInv).sort();
      const invCounts = invLabels.map(k => byInv[k]);
      Plotly.newPlot('chartByInterviewer', [{
        type: 'bar',
        x: invLabels,
        y: invCounts,
        marker: { color: '#7a9e9e' },
      }], { template: 'plotly_white', margin: { t: 20, b: 80, l: 50 }, xaxis: { tickangle: -45 }, yaxis: { title: 'Surveys' }, font: { family: 'DM Sans, sans-serif' } }, { responsive: true });
    } else {
      document.getElementById('breakdownInterviewer').hidden = true;
    }
    if (eaCol) {
      document.getElementById('breakdownEA').hidden = false;
      const byEA = countByColumn(eaCol);
      const eaLabels = Object.keys(byEA).sort();
      const eaCounts = eaLabels.map(k => byEA[k]);
      Plotly.newPlot('chartByEA', [{
        type: 'bar',
        x: eaLabels,
        y: eaCounts,
        marker: { color: '#8b7355' },
      }], { template: 'plotly_white', margin: { t: 20, b: 80, l: 50 }, xaxis: { tickangle: -45 }, yaxis: { title: 'Surveys' }, font: { family: 'DM Sans, sans-serif' } }, { responsive: true });
    } else {
      document.getElementById('breakdownEA').hidden = true;
    }

    const incomeSeries = data.map(r => sumRow(r, selectedIncome));
    const expendSeries = data.map(r => sumRow(r, selectedExpend));
    const meanIncome = incomeSeries.length ? incomeSeries.reduce((a, b) => a + b, 0) / incomeSeries.length : 0;
    const meanExpend = expendSeries.length ? expendSeries.reduce((a, b) => a + b, 0) / expendSeries.length : 0;
    const meanSavings = meanIncome - meanExpend;

    document.getElementById('metrics').innerHTML =
      '<div class="metric"><div class="label">Mean income</div><div class="value">' + formatNum(meanIncome) + '</div></div>' +
      '<div class="metric"><div class="label">Mean expenditure</div><div class="value">' + formatNum(meanExpend) + '</div></div>' +
      '<div class="metric"><div class="label">Mean savings (income − exp)</div><div class="value">' + formatNum(meanSavings) + '</div></div>' +
      '<div class="metric"><div class="label">Households</div><div class="value">' + data.length.toLocaleString() + '</div></div>';

    const layout = { template: 'plotly_white', margin: { t: 30, b: 40 }, font: { family: 'DM Sans, sans-serif' } };

    Plotly.newPlot('chartIncome', [{
      type: 'histogram',
      x: incomeSeries,
      nbinsx: 50,
      marker: { color: '#c4a35a' },
    }], { ...layout, title: 'Income distribution', xaxis: { title: 'Income' }, yaxis: { title: 'Count' } }, { responsive: true });

    Plotly.newPlot('chartExpend', [{
      type: 'histogram',
      x: expendSeries,
      nbinsx: 50,
      marker: { color: '#7a9e9e' },
    }], { ...layout, title: 'Expenditure distribution', xaxis: { title: 'Expenditure' }, yaxis: { title: 'Count' } }, { responsive: true });

    if (selectedGroup) {
      document.getElementById('sectionByGroup').hidden = false;
      document.getElementById('groupSectionTitle').textContent = 'By ' + selectedGroup;

      const byGroup = {};
      data.forEach((r, i) => {
        const g = String(r[selectedGroup] ?? '');
        if (!byGroup[g]) byGroup[g] = { income: [], expend: [] };
        byGroup[g].income.push(incomeSeries[i]);
        byGroup[g].expend.push(expendSeries[i]);
      });
      const groups = Object.keys(byGroup).sort();
      const safeMean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
      const meanIncByGroup = groups.map(g => safeMean(byGroup[g].income));
      const meanExpByGroup = groups.map(g => safeMean(byGroup[g].expend));

      Plotly.newPlot('chartIncomeByGroup', [{
        type: 'bar',
        x: groups,
        y: meanIncByGroup,
        marker: { color: '#c4a35a' },
      }], { ...layout, title: 'Mean income by ' + selectedGroup, xaxis: { tickangle: -45 } }, { responsive: true });

      Plotly.newPlot('chartExpendByGroup', [{
        type: 'bar',
        x: groups,
        y: meanExpByGroup,
        marker: { color: '#7a9e9e' },
      }], { ...layout, title: 'Mean expenditure by ' + selectedGroup, xaxis: { tickangle: -45 } }, { responsive: true });
    } else {
      document.getElementById('sectionByGroup').hidden = true;
    }

    const scatterTrace = {
      type: 'scatter',
      mode: 'markers',
      x: incomeSeries,
      y: expendSeries,
      marker: { size: 6, opacity: 0.6 },
      name: selectedGroup ? selectedGroup : 'Households',
    };
    if (selectedGroup) {
      scatterTrace.marker.color = data.map(r => String(r[selectedGroup] ?? ''));
    } else {
      scatterTrace.marker.color = '#c4a35a';
    }
    const scatterData = [scatterTrace];
    let maxVal = (incomeSeries.length || expendSeries.length)
      ? Math.max(...incomeSeries, ...expendSeries)
      : 0;
    if (!Number.isFinite(maxVal) || maxVal <= 0) maxVal = 1;
    scatterData.push({
      type: 'scatter',
      mode: 'lines',
      x: [0, maxVal],
      y: [0, maxVal],
      line: { dash: 'dash', color: '#999' },
      name: 'y = x',
    });
    Plotly.newPlot('chartScatter', scatterData, {
      ...layout,
      title: 'Household income vs expenditure',
      xaxis: { title: 'Income' },
      yaxis: { title: 'Expenditure' },
      showlegend: true,
    }, { responsive: true });

    const table = document.getElementById('dataTable');
    const head = columns.map(c => '<th>' + escapeHtml(c) + '</th>').join('');
    const body = data.slice(0, 500).map(r =>
      '<tr>' + columns.map(c => '<td>' + escapeHtml(String(r[c] ?? '')) + '</td>').join('') + '</tr>'
    ).join('');
    table.innerHTML = '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody>';
  }

  function formatNum(x) {
    return Number.isFinite(x) ? Math.round(x).toLocaleString() : '—';
  }

  function init() {
    document.getElementById('fileInput').addEventListener('change', function () {
      const files = this.files;
      if (!files.length) return;
      let allRows = [];
      let done = 0;
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = function () {
          const rows = parseFile(reader.result, file.name);
          allRows = allRows.concat(rows);
          done++;
          if (done === files.length) setData(allRows);
        };
        reader.readAsText(file, 'UTF-8');
      });
    });

    document.getElementById('loadSample').addEventListener('click', function () {
      setData(loadSampleData());
    });

    document.getElementById('applyColumns').addEventListener('click', render);

    const zone = document.getElementById('uploadZone');
    zone.addEventListener('dragover', function (e) {
      e.preventDefault();
      zone.classList.add('dragover');
    });
    zone.addEventListener('dragleave', function () {
      zone.classList.remove('dragover');
    });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      zone.classList.remove('dragover');
      const files = e.dataTransfer.files;
      if (!files.length) return;
      let allRows = [];
      let done = 0;
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = function () {
          const rows = parseFile(reader.result, file.name);
          allRows = allRows.concat(rows);
          done++;
          if (done === files.length) setData(allRows);
        };
        reader.readAsText(file, 'UTF-8');
      });
    });

    const samplePath = (CONFIG.sampleDataUrl || '').trim();
    if (!samplePath) return;
    fetch(samplePath).then(r => {
      if (r.ok) return r.text();
      throw new Error('No sample');
    }).then(text => {
      const rows = parseFile(text, 'sample_export.csv');
      if (rows && rows.length) setData(rows);
    }).catch(() => {});
  }

  init();
})();
