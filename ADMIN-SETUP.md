# 용전점 관리자 페이지 배포
관리자 웹 서비스와 고객 페이지를 별도 Render 서비스로 운영합니다.
## 저장소
index.html, site-data.json, admin-server.cjs, package.json을 기존 GitHub 저장소 루트에 등록합니다. 고객 Static Site의 Manual Deploy → Deploy latest commit으로 변경된 index.html을 반영하세요.
관리 서비스는 Render New → Web Service, Public Git Repository로 동일 저장소를 연결합니다. Runtime Node, Build Command: echo "No install required", Start Command: node admin-server.cjs, Free 인스턴스 선택. 무료 인스턴스 유휴 시 대기 시간이 발생할 수 있습니다.
## Render 관리자 서비스 환경변수
ADMIN_ID: 사용자 지정 아이디
ADMIN_PASSWORD: 사용자 지정 초기 비밀번호 (외부에 노출되지 않도록 비밀 환경변수에 직접 입력)
GITHUB_TOKEN: GitHub fine-grained personal access token, 해당 yongjeon-himart 저장소의 Contents read/write로만 제한하고 만료 기간 설정. 환경변수는 서버 서비스에만 저장하고 공개 저장소에 저장하지 않습니다.
## 동작
관리자로 로그인하여 실제 확인된 행사 정보를 입력하고 저장 버튼을 누릅니다. 서버는 site-data.json만 수정하고 GitHub에 커밋합니다. 고객 페이지에서 GitHub 공개 데이터 파일을 매번 새로고침 시 읽어오므로 캐시가 갱신되면 적용됩니다. 외부 데이터가 일시적으로 불가하면 기본 화면으로 표시합니다.
관리자 로그인은 IP별 실패 5회/15분 제한, 세션 만료 8시간, Secure HttpOnly 쿠키, CSRF 토큰을 사용합니다. 비밀번호는 초기 설정 후 강력한 새 비밀번호로 변경하세요.
관리 서버는 고객 개인정보를 수집·저장하지 않습니다. 토큰 만료 또는 무료 서버 휴면 시 관리자 작업이 실패하거나 지연될 수 있습니다.
카드 할인 가격은 조건을 명확히 확인한 후 입력합니다. 임의 가격은 넣지 않았습니다.
