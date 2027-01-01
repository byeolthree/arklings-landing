// 채널 계정 연결을 시작하고 돌아오는 길에서 함께 쓰는 이름. 돌아올 주소는 각 회사의 앱 설정과 글자까지 같아야 한다.
export const callbackPath = (channel: string) => `/api/channels/${channel}/callback`;
export const stateCookie = (channel: string) => `arklings_${channel}_state`;
// 스레드의 돌아오는 곳(threads/callback)이 쓰는 이름
export const THREADS_CALLBACK = callbackPath("threads");
export const THREADS_STATE = stateCookie("threads");
