/**
 * 6학년 업무 공유 – 캘린더 자동 연결 (Google Apps Script)
 * tomyattic(캘린더 주인) 계정에서 한 번만 설치합니다.
 * 페이지가 열릴 때마다 아래 캘린더의 일정을 읽어 돌려줍니다.
 */
const KEY = 'Firestore config/app 의 calendarKey 와 같은 값을 넣으세요';   // 페이지와 맞춘 열쇠. Firestore config/app 의 calendarKey 와 같아야 합니다.
const CALS = [
  {id: 'i14ugoo2000et13j5rtuv36kdo@group.calendar.google.com', name: '2026 6학년'},
  {id: 'sr09up8mobc8dkn8a98ll0ret0@group.calendar.google.com', name: '학교업무'},
  {id: 'c_58a5ac2ec95d1bfab2c243490bd8e74d69c063ec9ea821fc0efe22e3da70b218@group.calendar.google.com', name: '2026 송원초'}
];
const TZ = 'Asia/Seoul';

function doGet(e) {
  const p = (e && e.parameter) || {};
  const cb = /^[A-Za-z_$][\w$]{0,40}$/.test(p.callback || '') ? p.callback : '';
  const out = body => cb
    ? ContentService.createTextOutput(cb + '(' + body + ');').setMimeType(ContentService.MimeType.JAVASCRIPT)
    : ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
  if (p.k !== KEY) return out(JSON.stringify({error: 'forbidden'}));
  const cache = CacheService.getScriptCache();
  let body = cache.get('feed');
  if (!body) {
    body = JSON.stringify(build_());
    if (body.length < 90000) cache.put('feed', body, 300);   // 5분 동안 재사용
  }
  return out(body);
}

function build_() {
  const from = new Date(); from.setDate(from.getDate() - 120);
  const to = new Date(); to.setDate(to.getDate() + 240);
  const fmt = d => Utilities.formatDate(d, TZ, "yyyy-MM-dd'T'HH:mm");
  const events = [];
  CALS.forEach(c => {
    const cal = CalendarApp.getCalendarById(c.id);
    if (!cal) return;
    cal.getEvents(from, to).forEach(ev => {
      const all = ev.isAllDayEvent();
      const end = all ? new Date(ev.getEndTime().getTime() - 86400000) : ev.getEndTime();
      events.push({cal: c.name, title: ev.getTitle(), allDay: all, start: fmt(ev.getStartTime()), end: fmt(end),
                   place: ev.getLocation() || '', memo: (ev.getDescription() || '').replace(/<[^>]+>/g, ' ')});
    });
  });
  return {updated: new Date().toISOString(), events: events};
}

/** 설치 확인용: 편집기에서 이 함수를 한 번 실행하면 권한 허용 창이 뜨고, 일정 개수가 로그에 나옵니다. */
function test() { Logger.log(build_().events.length + '개 일정'); }
