const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;

const engineStr = fs.readFileSync('chart-engine.js', 'utf8');
const rendererStr = fs.readFileSync('chart-renderer.js', 'utf8');

const { window } = new JSDOM(`<!DOCTYPE html><html><body><div id="chart-container"></div></body></html>`);
global.window = window;
global.document = window.document;
global.requestAnimationFrame = cb => setTimeout(cb, 0);

eval(engineStr);
eval(rendererStr);

try {
  const html = window.ChartRenderer.renderFullChart("John Michael Smith", 15, 6, 1980);
  document.getElementById('chart-container').innerHTML = html;
  
  // mock dataset since jsdom dataset has quirks with dataset parsing sometimes
  window.ChartRenderer.wireChartInteractions(document.getElementById('chart-container'));
  console.log("SUCCESS. Chart rendered successfully.");
  
  // Simulate click on a month cell
  const cells = document.querySelectorAll('.cr-m-cm-cell');
  if(cells.length > 0) {
     cells[0].click();
     const dayModal = document.querySelector('#cr-day-modal');
     console.log(dayModal.innerHTML.substring(0, 500));
  }
} catch (e) {
  console.error("ERROR rendering chart:", e);
}
