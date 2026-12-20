// Load the regression scenario through persistence, without a product test button.
export async function loadNarrowRoadFixture(page) {
  await page.evaluate(async () => {
    const {representativePlot, representativeScenario, narrowRoadOptions} = await import('/src/demo.ts');
    const options = narrowRoadOptions();
    history.replaceState(null,'',location.pathname);
    localStorage.setItem('bangkok-massing-v1', JSON.stringify({
      plot: representativePlot, scenario: representativeScenario, options,
      use: 'office', selected: 0, frontageMode: 'auto', roadWidthMode: 'auto',
      edited: Object.fromEntries(options.map(option => [option.name, true])),
      programsByUse: {residential: {}, office: {}}, draw: false, error: null,
    }));
  });
  await page.reload();
}
