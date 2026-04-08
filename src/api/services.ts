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
  ECO: 'GreenTourService1',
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

/** 지역코드 참조 (areaCode) */
export const AREA_CODES: Record<string, string> = {
  '1': '서울', '2': '인천', '3': '대전', '4': '대구',
  '5': '광주', '6': '부산', '7': '울산', '8': '세종',
  '31': '경기', '32': '강원', '33': '충북', '34': '충남',
  '35': '경북', '36': '경남', '37': '전북', '38': '전남', '39': '제주',
};

/** 관광타입 ID (contentTypeId) - 국문 기준 */
export const CONTENT_TYPES: Record<string, string> = {
  '12': '관광지', '14': '문화시설', '15': '축제공연행사',
  '25': '여행코스', '28': '레포츠', '32': '숙박',
  '38': '쇼핑', '39': '음식점',
};
