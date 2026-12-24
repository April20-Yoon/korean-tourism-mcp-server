export const BASE_URL = 'https://apis.data.go.kr/B551011';

/** 다국어 관광정보 서비스 경로 (언어코드 → 서비스명) */
export const LANG_SERVICES: Record<string, string> = {
  KOR: 'KorService2',
  ENG: 'EngService2',
  JPN: 'JpnService2',
  CHS: 'ChsService2',
  CHT: 'ChtService2',
  GER: 'GerService2',
  FRE: 'FreService2',
  SPN: 'SpnService2',
  RUS: 'RusService2',
};

/** 테마별/특화 서비스 경로 */
export const SERVICES = {
  WELLNESS: 'WellnessTursmService',
  MEDICAL: 'MdclTursmService',
  PET: 'KorPetTourService2',
  BARRIER_FREE: 'KorWithService2',
  CAMPING: 'GoCamping',
  PHOTO_CONTEST: 'PhokoAwrdService',
  PHOTO_GALLERY: 'PhotoGalleryService1',
  AUDIO_GUIDE: 'Odii',
  TRAILS: 'Durunubi',
  DEMAND: 'AreaTarResDemService',
  INTENSITY: 'AreaTarDemDsService',
  DIVERSITY: 'AreaTarDivService',
  CONGESTION: 'TatsCnctrRateService',
  VISITOR: 'DataLabService',
  RELATED: 'TarRlteTarService1',
  HUB: 'LocgoHubTarService1',
  JOBS: 'tursmService',
} as const;

/** 서비스 경로 → data.go.kr에서 활용신청할 API 이름과 번호 (https://www.data.go.kr/data/<번호>/openapi.do) */
export const API_PAGES: Record<string, { name: string; id: string }> = {
  KorService2: { name: '국문 관광정보 서비스', id: '15101578' },
  EngService2: { name: '영문 관광정보서비스', id: '15101753' },
  JpnService2: { name: '일문 관광정보서비스', id: '15101760' },
  ChsService2: { name: '중문 간체 관광정보서비스', id: '15101764' },
  ChtService2: { name: '중문 번체 관광정보서비스', id: '15101769' },
  GerService2: { name: '독어 관광정보서비스', id: '15101805' },
  FreService2: { name: '불어 관광정보서비스', id: '15101808' },
  SpnService2: { name: '서어 관광정보서비스', id: '15101811' },
  RusService2: { name: '노어 관광정보서비스', id: '15101831' },
  WellnessTursmService: { name: '웰니스관광정보', id: '15144030' },
  MdclTursmService: { name: '의료관광정보', id: '15143913' },
  KorPetTourService2: { name: '반려동물_동반여행_서비스', id: '15135102' },
  KorWithService2: { name: '무장애 여행 정보', id: '15101897' },
  GoCamping: { name: '고캠핑 정보 조회서비스', id: '15101933' },
  PhokoAwrdService: { name: '관광공모전(사진) 수상작 정보', id: '15145706' },
  PhotoGalleryService1: { name: '관광사진 정보', id: '15101914' },
  Odii: { name: '관광지 오디오 가이드정보', id: '15101971' },
  Durunubi: { name: '두루누비 정보 서비스', id: '15101974' },
  AreaTarResDemService: { name: '지역별 관광 자원 수요', id: '15152138' },
  AreaTarDemDsService: { name: '지역별 관광 수요 강도', id: '15151868' },
  AreaTarDivService: { name: '지역별 관광 다양성', id: '15151365' },
  TatsCnctrRateService: { name: '관광지 집중률 방문자 추이 예측 정보', id: '15128555' },
  DataLabService: { name: '빅데이터_지역별 방문자수', id: '15101972' },
  TarRlteTarService1: { name: '관광지별 연관 관광지 정보', id: '15128560' },
  LocgoHubTarService1: { name: '기초지자체 중심 관광지 정보', id: '15128559' },
  tursmService: { name: '관광인_채용정보_서비스', id: '15125070' },
};

/** 모든 도구가 같은 법정동 코드를 쓴다. 옛 지역코드(areaCode 1~39)는 자료 대부분에서 비어 있어 쓰지 않는다. */
export const AREA_CODE_DESC =
  '법정동 시도코드 (11 서울, 26 부산, 27 대구, 28 인천, 30 대전, 31 울산, 36 세종, 41 경기, 43 충북, 44 충남, ' +
  '47 경북, 48 경남, 50 제주, 51 강원, 52 전북, 12 전남광주통합특별시(옛 광주·전남))';
export const SIGUNGU_CODE_DESC =
  '법정동 시군구코드 5자리 (예: 11110 종로구, 47130 경주시, 12850 완도군). 모르면 get_region_codes로 먼저 찾을 것';

/** 관광정보 계열 서비스의 지역 조건. 시군구는 앞의 시도 두 자리를 뺀 세 자리로 보내야 한다. */
export function regionParams(areaCode?: string, sigunguCode?: string): Record<string, string | undefined> {
  // 세종시는 시군구가 없고 시도 자리에 36110을 넣어야 한다.
  if (areaCode?.startsWith('36') || sigunguCode === '36110') return { lDongRegnCd: '36110' };
  const five = sigunguCode?.length === 5 ? sigunguCode : undefined;
  return {
    lDongRegnCd: areaCode || five?.slice(0, 2),
    lDongSignguCd: five ? five.slice(2) : sigunguCode,
  };
}

/** 관광타입 ID (contentTypeId) - 국문 기준 */
export const CONTENT_TYPES: Record<string, string> = {
  '12': '관광지', '14': '문화시설', '15': '축제공연행사',
  '25': '여행코스', '28': '레포츠', '32': '숙박',
  '38': '쇼핑', '39': '음식점',
};
