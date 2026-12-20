# 롯데하이마트 용전점 모바일 랜딩페이지

## 먼저 열어보기
압축을 풀고 index.html을 더블클릭하세요. 별도 설치가 필요 없으며 CSS, JavaScript와 연출 이미지를 모두 HTML 파일에 포함했습니다. 파일을 수정할 때는 메모장보다 VS Code 등 코드 편집기를 추천합니다.

## 사용 전 확인
- 매장 주소: 대전광역시 동구 한밭대로 1262 (용전동)
- 대표 문의: 0507-1340-9811 (한국관광공사 공개 정보, 게시 전 최신 번호 확인 권장)
- 출처: https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=142521
- 카카오톡 상담: 공식 1:1 채팅 URL을 확인하여 index.html 안의 STORE.kakaoUrl 값에 입력합니다. 공란이면 연결 미확인 안내를 표시합니다. 임의 채널을 연결하지 않습니다.
- 네이버 지도: 매장명 기반 검색 결과를 엽니다. 원하는 정확한 매장 공유 URL을 확인하면 STORE.mapUrl에 교체할 수 있습니다.
- 현재 확인되지 않은 가격, 행사 기간, 재고, 카드별 조건은 기재하지 않았습니다. 3종·7종 구성은 추천 예시입니다. 0원 혜택 문구는 실제 대상 상품 및 해당 카드 조건 확인 후 게시하세요.
- 상담 내용은 서버로 전송·저장하지 않습니다. 고객이 복사한 메시지를 직접 카카오톡으로 보내거나 전화 상담합니다. 고객 DB 저장, 광고 추적, 자동 접수 기능은 포함하지 않았습니다.
- 이미지: AI 연출 이미지입니다. 원본 제품 사진이 아닙니다.

## GitHub에 무료 업로드
1. https://github.com/new 에 접속해 저장소를 만듭니다.
2. Repository name 예시: yongjeon-himart. 공개 또는 비공개 저장소를 선택합니다.
3. 저장소에 index.html과 README.md를 업로드합니다(압축 파일 자체를 올리지 마세요).
4. Commit changes를 선택합니다. 브랜치는 기본 main으로 두세요.
5. 참고: https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository

## Render에 무료 배포
1. https://dashboard.render.com 에 가입 또는 로그인합니다.
2. New → Static Site를 선택합니다. Web Service가 아닙니다.
3. GitHub 계정을 연동하고 위 저장소를 선택합니다.
4. Name: yongjeon-himart (사용 가능한 이름 선택)
5. Branch: main (실제 브랜치와 같게)
6. Root Directory: 공란 (저장소 루트에 index.html을 업로드한 경우).
7. Build Command: 공란 허용 시 공란, 필수 입력이면 echo "No build required" 입력.
8. Publish Directory: . (마침표 한 개, 저장소 루트)
9. Deploy Static Site를 누르고 완료되면 실제 onrender.com 주소를 확인합니다.
10. 휴대폰에서 링크를 열고 메뉴, 계산기, 전화, 지도, 카카오톡을 테스트하세요.

공식 문서: https://render.com/docs/static-sites
Static Site 무료 배포는 사용량 한도가 있습니다. 실제 도메인 생성과 배포에는 본인 GitHub/Render 계정 연결이 필요합니다. 주소는 아직 생성되지 않았습니다.

## 행사 내용 수정
index.html에서 검색(Ctrl+F)으로 바꿀 문구를 찾습니다.
- 연락처: STORE 객체 및 HTML의 전화 표시 기본값(스크립트 실행 전 표시) 수정
- 카카오 1:1 채팅: STORE.kakaoUrl
- 행사 상품/가격: display, zero, package 섹션에서 실제 확인된 정보만 갱신
- 가격 추가 시 결제금액, 카드 혜택 조건, 최종 체감가, 기간, 수량 등 명확히 표시
GitHub에서 수정한 파일을 같은 브랜치에 커밋하면 Render 자동 배포 설정에 따라 변경됩니다.

## 계산기
할인 전 구독 총액 = 월 구독료 × 기간 + 별도비용
할인 적용 월 체감가 = max(0, 월 구독료 - 월 할인액)
할인 적용 예상 총액 = 월 체감가 × 기간 + 별도비용
일시불 대비 차이 = 할인 적용 예상 총액 - 일시불 구매가
카드 연회비/실적 미충족/중도해지 등의 비용은 계산하지 않습니다.
