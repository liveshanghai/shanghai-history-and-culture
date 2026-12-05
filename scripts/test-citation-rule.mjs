import { isLocatableLocator, loadContent, sourceCitationGaps } from './lib.mjs';

const cases = [
  { locator: '待补充', expectRejected: true },
  { locator: '机构主页', expectRejected: true },
  { locator: 'see website', expectRejected: true },
  { locator: 'TBD', expectRejected: true },
  { locator: '具体出处见来源页', expectRejected: true },
  { locator: '第一篇饮食业 第一章行业沿革 第二节 形成和发展', expectRejected: false },
  { locator: '页面主标题“浦东新区”；首段概况', expectRejected: false },
  { locator: 'Breadcrumb: Home > District Overview; heading “History”', expectRejected: false }
];

const failures = [];
for (const item of cases) {
  const accepted = isLocatableLocator(item.locator);
  const gapped = sourceCitationGaps({ sources: ['src-test'], source_details: [{ source_id: 'src-test', title: 'Test title', locator: item.locator }] }).length > 0;
  if (accepted === item.expectRejected || gapped !== item.expectRejected) {
    failures.push({ locator: item.locator, accepted, gapped, expectRejected: item.expectRejected });
  }
}

const withDetails = loadContent().filter((entry) => !entry.error && Array.isArray(entry.data.source_details) && entry.data.source_details.length);
const gappedRealEntries = withDetails.filter((entry) => sourceCitationGaps(entry.data).length).length;
const report = {
  probes: cases.length,
  probeFailures: failures,
  entriesWithSourceDetails: withDetails.length,
  entriesWithSourceDetailsStillGapped: gappedRealEntries
};
console.log(JSON.stringify(report, null, 2));
if (failures.length || gappedRealEntries) process.exitCode = 1;
