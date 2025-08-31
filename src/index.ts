import "@logseq/libs";
import dayjs from "dayjs";
import weekOfYear from "dayjs/plugin/weekOfYear";

dayjs.extend(weekOfYear);

const getWeekID = (dayjs: dayjs.Dayjs) => {
  const start = dayjs.startOf("week");
  const year = start.get("year");
  const w = start.week();
  return `w-${year}-${w}`;
};

const getWeeks = (d: dayjs.Dayjs): dayjs.Dayjs[] => {
  const start = d.clone().startOf("week");
  return Array(7)
    .fill(0)
    .map((_, i) => start.add(i, "day"));
};

const addWeek = async () => {
  const page = await logseq.Editor.getCurrentPage();
  const day = page?.journalDay
    ? dayjs(page.journalDay.toString(), "YYYYMMDD")
    : dayjs();

  const wid = getWeekID(day);

  await logseq.Editor.insertAtEditingCursor(` #${wid}`);
  await createWeekPage(wid, day);
};

const createWeekPage = async (wid: string, day: dayjs.Dayjs) => {
  const targetDays = getWeeks(day);
  const wpage = await logseq.Editor.getPage(wid);
  if (!wpage) {
    await logseq.Editor.createPage(wid, {});
    await logseq.Editor.appendBlockInPage(
      wid,
      `${targetDays[0].format("MM/DD")} - ${targetDays[6].format("MM/DD")}`
    );
  }

  const blocks = await logseq.Editor.getPageBlocksTree(wid);
  const exists =
    blocks.filter((v) => v.content.startsWith("w-page")).length != 0;

  if (!exists) {
    const b = await logseq.Editor.appendBlockInPage(wid, "w-page");
    if (!b) return;
    const days = targetDays.map((v) => v.format("#YYYY/MM/DD")).join(" ");
    await logseq.Editor.insertBlock(b.uuid, days, {
      sibling: false,
      before: false,
    });
    await logseq.App.insertTemplate(b.uuid, "weekly");
  }
};

const main = () => {
  logseq.UI.showMsg(`Hello World, ${getWeekID(dayjs())}`);
  logseq.Editor.registerSlashCommand("Week ID", async () => {
    await addWeek();
  });

  logseq.App.onTodayJournalCreated(async () => {
    const wid = getWeekID(dayjs());
    await createWeekPage(wid, dayjs());
  });
};

logseq.ready(main).catch(console.error);
