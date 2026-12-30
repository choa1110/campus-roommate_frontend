import { useState } from 'react'
import { Modal, Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native'

const documents = {
  '이용약관': [
    ['서비스와 계약', 'UniHouse는 대학 생활권의 주거 정보, 룸메이트 모집, 자유게시판과 채팅을 제공합니다. 만 19세 이상인 대학생만 가입할 수 있습니다. 비공개 테스트에는 사전에 참여에 동의하고 본인의 가천대 Google 계정을 등록한 초대자만 참여할 수 있습니다. 운영 담당자는 테스트 운영자이며 문의처는 support@example.invalid입니다. 가천대 비공개 베타는 첫 초대일부터 7일간 진행하며 참여 전에 정확한 일정을 안내합니다.'],
    ['계정과 학교 인증', '본인의 Google 계정으로 접속하고 계정을 다른 사람과 공유하지 마세요. 학교 이메일 인증은 서비스 이용에 필요하며 매년 갱신합니다. 인증은 해당 메일함에 접근할 수 있다는 뜻입니다. 재학 여부나 신원, 매물의 안전을 보증하지 않습니다.'],
    ['거래 전 확인', '당사자가 게시한 매물과 조건을 직접 확인하세요. UniHouse는 이 화면에서 계약을 체결하거나 보증금과 월세를 수납하지 않습니다. 계약 상대방과 권한을 확인하기 전 송금하지 마세요.'],
    ['게시물과 대화', '본인이 사용할 권리가 있는 글과 사진, 영상만 등록하세요. 타인의 얼굴이나 목소리, 현관 비밀번호, 계약서가 담긴 영상은 올리지 마세요. 게시물의 권리는 작성자에게 있으며, 서비스는 게시와 전송에 필요한 범위에서 이를 표시합니다. 타인의 연락처나 사적인 대화를 동의 없이 게시하지 마세요.'],
    ['금지 행위', '허위 매물, 사기, 사칭, 괴롭힘, 혐오·성적 괴롭힘, 스팸, 무단 광고, 타인 정보 수집 및 서비스 방해를 금지합니다.'],
    ['신고와 이용 정지', '게시글이나 채팅을 신고할 수 있습니다. 상대방을 차단하면 서로의 글과 대화가 숨겨집니다. 운영자는 신고 매물을 숨기고 위반 여부를 검토한 뒤 계정 이용을 정지할 수 있습니다. 정지 중에는 기존 글이 남을 수 있고, 해제할 때까지 글 열람·작성과 채팅을 이용할 수 없습니다. 다시 로그인하면 사유를 확인하거나 탈퇴할 수 있습니다. 이의신청은 support@example.invalid으로 보내 주세요. 베타 정지는 최대 7일이며 이의신청에는 접수일부터 7일 이내에 답변합니다.'],
    ['탈퇴와 변경 안내', '앱 설정에서 회원 탈퇴를 신청할 수 있습니다. 처리된 탈퇴는 되돌릴 수 없습니다. 삭제 범위와 남는 정보는 개인정보 처리방침을 확인하세요. 정식 시행일과 변경 공지 방식은 공개 전에 안내할 예정입니다.']
  ],
  '개인정보 처리방침': [
    ['누가 처리하나요?', 'UniHouse 비공개 검증판의 처리 내역입니다. 비공개 베타의 개인 운영자 및 개인정보 담당자는 테스트 운영자입니다. 문의는 support@example.invalid으로 보내 주세요.'],
    ['가입과 로그인', 'Google에서 받은 이메일 주소, 이름, 제공자와 계정 식별자를 계정 생성 및 본인 구분에 사용합니다. 회원 번호와 세션 버전은 접근 권한을 확인하는 데 사용합니다.'],
    ['프로필과 학교 인증', '닉네임은 다른 이용자에게 표시되며 학교와 성별은 게시글 분류에, 선택한 프로필 사진은 프로필 표시에 사용합니다. 실제 인증을 신청하면 학교 이메일 주소로 인증번호를 보냅니다. 가입에는 학교 인증이 필요합니다. 비공개 모의 체험판은 외부로 발송하지 않습니다. 인증 코드는 5분간 유효하고 서버는 인증된 학교 주소의 원문 대신 키를 이용한 해시값, 도메인, 인증 만료일을 회원 정보에 저장합니다. 학교 검토 요청 시 계정별 최근 신청 학교명을 저장합니다. 학교를 바꾸면 인증이 해제됩니다.'],
    ['게시글과 채팅', '매물 주소·가격·설명·사진·선택 영상, 구인 조건·생활 습관과 글, 댓글, 좋아요와 찜 내역, 대화 참여자와 메시지·전송 시각·읽음 상태를 저장합니다. 최근 검색어와 관심 글 번호, 반응 읽음 상태는 이 기기에 계정별로 저장합니다. 게시글과 댓글은 열람 가능한 회원에게 표시되며 대화는 참여자가 볼 수 있습니다. 기숙사 호실 등 민감한 위치 정보는 공개하지 마세요.'],
    ['신고와 차단', '신고자와 대상 회원 번호, 게시글 또는 대화방 번호, 신고 사유와 처리 시각, 검토자 번호, 차단 관계, 정지 사유와 시각을 서비스 운영에 사용합니다. 신고 목록에는 채팅 원문과 신고자 실명이 표시되지 않습니다.'],
    ['기기 저장과 선택권', '웹 로그인은 탭의 세션 저장소를 사용합니다. 모바일에서 로그인 유지를 선택하면 기기에 인증 정보를 저장합니다. 궁합 조건은 계정별로 이 기기에만 보관하고 룸메이트 목록에서 초기화할 수 있습니다. 최근 매물 번호는 기기에 최대 20개 저장하며 앱 설정에서 끄거나 지울 수 있습니다. 모바일에는 채팅 기록도 저장됩니다.'],
    ['보유와 삭제', '회원 정보는 이용 중 보관합니다. 탈퇴 시 운영 DB에서 본인 계정 식별값과 프로필을 제거하고 본인이 쓴 글·사진·댓글, 좋아요, 찜, 차단 관계와 보낸 메시지를 삭제합니다. 다른 사람이 작성한 메시지와 신고·검토 기록, 연결에 쓰인 내부 번호는 남을 수 있습니다. 영상 삭제 시 앱에서 연결을 해제합니다. 관리 대상인 원본과 변환 파일은 정리 대기열을 거치며 저장소 정리 기능이 꺼져 있으면 파일이 남습니다. 기존 재생 링크나 캐시는 계속 열릴 수 있습니다. 다른 기기의 사본은 원격 삭제되지 않습니다. 가천대 베타는 종료 또는 철회 시 접근을 차단하고 7일 안에 운영자 관리 명단과 테스트 데이터를 정리합니다. 신고·제재 기록은 생성일부터 최대 30일간 보관합니다. 운영자의 삭제 기한과 업체의 복구용 사본 보관 기간은 다릅니다.'],
    ['외부 처리와 안전조치', 'Firebase Hosting이 로그인 화면을 제공하고 Google이 로그인을 처리합니다. 싱가포르 리전의 Render에서 로그인과 학교 인증 요청을 처리하고 Neon에 회원 정보, 게시글과 채팅을 저장합니다. 초대 확인을 위해 가천대 이메일을 Google 테스트 사용자 목록과 Render 설정에 등록합니다. 같은 주소가 Neon에 로그인 이메일로 저장됩니다. 인증번호는 Gmail을 통해 학교 메일로 발송하며 발송 계정의 보낸편지함에 기록이 남을 수 있습니다. 테스트에서는 AWS 영상 처리를 사용하지 않습니다. 싱가포르 외 국가에서도 관리·지원과 백업 처리가 이뤄질 수 있습니다.'],
    ['서비스별 보관 기간', 'Render Hobby 로그는 7일입니다. 이전 배포의 환경변수는 복구될 수 있어 명단을 지워도 즉시 모든 사본이 사라지지는 않습니다. Neon 무료 즉시 복원 범위는 최대 6시간 또는 변경량 1GB입니다. Neon의 자체 복구용 이전 저장 파일과 데이터베이스 로그는 각각 30일간 보관될 수 있습니다. Gmail 휴지통은 최대 30일이며 운영자는 발송 기록을 정리할 때 해당 메일을 휴지통에서도 삭제합니다. Google 일반 정책상 암호화된 백업에 최대 6개월 남을 수 있습니다. Google 서비스별 로그와 Render 이전 설정 사본의 최종 삭제 시점은 확인되지 않았습니다.'],
    ['권리 행사와 문의', '프로필에서 정보를 수정하고 앱 설정에서 탈퇴할 수 있습니다. 열람·정정·삭제·처리정지, 참여 철회 및 초대 목록 삭제는 테스트 운영자 담당자에게 support@example.invalid으로 요청해 주세요. 비밀번호나 인증번호를 보내지 마세요. 초대 목록에 등록하지 않으면 비공개 테스트에 참여할 수 없습니다.']
  ]
}

export default function Policies() {
  const [open, setOpen] = useState<keyof typeof documents | null>(null)
  const close = () => setOpen(null)
  return <View style={{ gap: 4 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18 }}>
      {(Object.keys(documents) as (keyof typeof documents)[]).map(key =>
        <Pressable key={key} accessibilityRole="button" onPress={() => setOpen(key)} style={{ paddingVertical: 13 }}>
          <Text style={{ color: '#086458', fontWeight: '700', textDecorationLine: 'underline' }}>{key}</Text>
        </Pressable>)}
    </View>
    <Text style={{ color: '#526B70', textAlign: 'center', fontSize: 12 }}>비공개 검증용 초안 · 2026.12.22</Text>
    <Modal visible={!!open} onRequestClose={close} animationType="slide">
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F4F8F7' }}>
        <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', flex: 1 }}>
          <View style={{ flexDirection: 'row', paddingHorizontal: 20, alignItems: 'center', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ color: '#104C49', fontSize: 21, fontWeight: '800' }}>{open}</Text>
            <Pressable accessibilityRole="button" onPress={close} style={{ padding: 16 }}><Text>닫기</Text></Pressable>
          </View>
          <ScrollView key={open} contentContainerStyle={{ padding: 20, gap: 16 }}>
            <Text style={{ color: '#784510' }}>가천대 비공개 베타 · 첫 초대일부터 7일</Text>
            {open && documents[open].map(([title, body]) =>
              <View key={title} style={{ padding: 18, gap: 8, backgroundColor: 'white', borderRadius: 14 }}>
                <Text accessibilityRole="header" style={{ fontSize: 17, fontWeight: '700', color: '#104C49' }}>{title}</Text>
                <Text selectable style={{ lineHeight: 24, color: '#243E42' }}>{body}</Text>
              </View>)}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  </View>
}
