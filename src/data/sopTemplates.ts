import type { DisasterTemplate, DisasterType, TriageLevel } from '../types/incident';

export const TRIAGE_META: Record<
  TriageLevel,
  { label: string; shortLabel: string; color: string; bg: string; desc: string }
> = {
  red: {
    label: '紅區（危急）',
    shortLabel: '紅・危急',
    color: '#EF4444',
    bg: '#3B1114',
    desc: '立即處置・優先後送（氣道/呼吸/循環危及生命）',
  },
  yellow: {
    label: '黃區（延遲）',
    shortLabel: '黃・延遲',
    color: '#F59E0B',
    bg: '#3A280A',
    desc: '生命徵象暫穩・每 15 分鐘重新評估',
  },
  green: {
    label: '綠區（輕傷）',
    shortLabel: '綠・輕傷',
    color: '#22C55E',
    bg: '#0E2E1C',
    desc: '可自行步行・集中管理安撫與定期觀察',
  },
  black: {
    label: '黑區（明顯死亡）',
    shortLabel: '黑・死亡',
    color: '#9CA3AF',
    bg: '#1F242D',
    desc: '覆蓋遺體、維持現場完整、記錄位置交警檢',
  },
};

export const COMMON_HOSPITALS: string[] = [
  '台大醫院',
  '台北榮總',
  '林口長庚',
  '三軍總醫院',
  '馬偕醫院',
  '亞東醫院',
  '雙和醫院',
  '新光醫院',
  '中國附醫',
  '台中榮總',
  '成大醫院',
  '奇美醫院',
  '高雄長庚',
  '高醫附醫',
  '高雄榮總',
  '慈濟醫院',
];

export const SOP_TEMPLATES: Record<DisasterType, DisasterTemplate> = {
  ems: {
    type: 'ems',
    name: '救護／大量傷病患（EMS / MCI）',
    shortName: 'EMS 救護',
    subtitle: '依《災害檢核表單（EMS 版本）》完整收錄 8 大階段',
    accentColor: '#EF4444',
    sourceNote: '來源：災害檢核表單（EMS 版本）',
    phases: [
      {
        id: 'ems-p1',
        orderLabel: '一',
        title: '抵達現場／資訊搜集',
        tasks: [
          {
            id: 'ems-1-1',
            title: '無線電回報',
            critical: true,
            details: [
              '1. 途中觀察回報',
              '2. 抵達現場回報（確認安全）',
              '3. 回報現場傷患初估人數與災害型態',
            ],
          },
          {
            id: 'ems-1-2',
            title: '車輛停放',
            details: [
              '1. 停放於上風處、安全距離及利於撤離之處',
              '2. 考量救護車進出動線（單向循環）',
              '3. 開啟警示燈並擺放交通錐',
            ],
          },
          {
            id: 'ems-1-3',
            title: '現場評估 (Scene Size-up)',
            critical: true,
            details: [
              '1. 評估現場環境安全與潛在危害（如化災、倒塌、交通）',
              '2. 評估傷患數量、受傷機轉與嚴重度',
              '3. 確認是否啟動大量傷病患（MCI）應變機制',
            ],
          },
          {
            id: 'ems-1-4',
            title: '初期指揮',
            details: [
              '1. 建立臨時救護指揮官（穿著背心）',
              '2. 分工任務（檢傷、治療、後送）',
            ],
          },
        ],
      },
      {
        id: 'ems-p2',
        orderLabel: '二',
        title: '請求支援',
        tasks: [
          {
            id: 'ems-2-1',
            title: '醫療與資源支援',
            critical: true,
            details: [
              '1. 請求增援救護車及救護人員',
              '2. 通知指揮中心通報急救責任醫院收治能量',
              '3. 必要時請求 DMAT、醫療指導醫師或除污支援',
              '4. 協調警察機關協助交通管制與動線引導',
            ],
          },
        ],
      },
      {
        id: 'ems-p3',
        orderLabel: '三',
        title: '區域建立與安全管制',
        tasks: [
          {
            id: 'ems-3-1',
            title: '個人防護 (BSI / PPE)',
            critical: true,
            details: [
              '1. 確認所有救護人員穿戴適當個人防護裝備',
              '2. 若涉化災或傳染病，落實對應等級防護衣著裝',
              '3. 確認無線電通訊頻道暢通',
            ],
          },
          {
            id: 'ems-3-2',
            title: '醫療區域規劃',
            details: [
              '1. 設立檢傷分類區（Triage）',
              '2. 劃設治療區（紅、黃、綠、黑區）',
              '3. 設置救護車待命區（Staging）與後送裝載區（Loading）',
            ],
          },
          {
            id: 'ems-3-3',
            title: '除污區對接',
            details: [
              '1. 若為危害物質事件，確認於冷區接收除污後傷患',
              '2. 落實「未經除污不得進入治療區及救護車」原則',
            ],
          },
        ],
      },
      {
        id: 'ems-p4',
        orderLabel: '四',
        title: '檢傷分類',
        tasks: [
          {
            id: 'ems-4-1',
            title: '初步檢傷 (START / JumpSTART)',
            critical: true,
            details: [
              '1. 執行步行、呼吸、灌流、意識快速評估',
              '2. 執行簡易救命處置（止血、暢通呼吸道）',
              '3. 配掛檢傷分類卡並統計各色人數',
            ],
          },
          {
            id: 'ems-4-2',
            title: '二次檢傷',
            details: [
              '1. 傷患移至治療區後持續監測生命徵象',
              '2. 依傷情變化隨時動態調整檢傷等級',
            ],
          },
        ],
      },
      {
        id: 'ems-p5',
        orderLabel: '五',
        title: '緊急醫療處置',
        tasks: [
          {
            id: 'ems-5-1',
            title: '紅區（危急）',
            critical: true,
            details: [
              '1. 優先穩定 ABCDE（氣道、呼吸、循環、失能、暴露）',
              '2. 控制大出血、處置張力性氣胸或休克',
            ],
          },
          {
            id: 'ems-5-2',
            title: '黃區（延遲）',
            details: [
              '1. 骨折固定、傷口包紮止血、疼痛處置',
              '2. 每 15 分鐘重新評估生命徵象',
            ],
          },
          {
            id: 'ems-5-3',
            title: '綠區（輕傷）',
            details: [
              '1. 集中管理、簡易包紮與安撫',
              '2. 定期觀察有無病情惡化徵兆',
            ],
          },
          {
            id: 'ems-5-4',
            title: '黑區（明顯死亡）',
            details: [
              '1. 覆蓋遺體、維持現場完整與隱私',
              '2. 記錄位置並配合警察及檢察單位後續處理',
            ],
          },
        ],
      },
      {
        id: 'ems-p6',
        orderLabel: '六',
        title: '後送與分流',
        tasks: [
          {
            id: 'ems-6-1',
            title: '醫院分散分流',
            critical: true,
            details: [
              '1. 依傷勢嚴重度及各院收治能量（重度/中度）分散後送',
              '2. 避免將所有傷患集中送往單一最近醫院',
            ],
          },
          {
            id: 'ems-6-2',
            title: '後送紀錄與交接',
            details: [
              '1. 登錄傷患檢傷卡號、姓名/特徵、後送車號與醫院',
              '2. 預先無線電通報目標醫院準備接應',
            ],
          },
        ],
      },
      {
        id: 'ems-p7',
        orderLabel: '七',
        title: '資訊整合與通報',
        tasks: [
          {
            id: 'ems-7-1',
            title: '人數核對',
            critical: true,
            details: [
              '1. 定時向現場指揮官及指揮中心回報各區剩餘人數',
              '2. 確認總傷患數與後送總數相符',
            ],
          },
          {
            id: 'ems-7-2',
            title: '病歷與交接紀錄',
            details: [
              '1. 確保救護紀錄表與檢傷分類卡存根完整留存',
              '2. 記錄特殊用藥或現場處置關鍵時間點',
            ],
          },
        ],
      },
      {
        id: 'ems-p8',
        orderLabel: '八',
        title: '現場復原',
        tasks: [
          {
            id: 'ems-8-1',
            title: '救護終止確認',
            details: [
              '1. 與搜救/消防單位確認現場無遺留待救傷患',
              '2. 向指揮官報備解除大量傷病患救護任務',
            ],
          },
          {
            id: 'ems-8-2',
            title: '人員清點與裝備補充',
            details: [
              '1. 救護人員健康狀況確認與心理支持（CISM）',
              '2. 救護車與器材清消、耗材補充回復戰備狀態',
            ],
          },
          {
            id: 'ems-8-3',
            title: '事後檢討',
            details: ['召開簡易任務檢討（Hot Wash），記錄需改善事項'],
          },
        ],
      },
    ],
  },

  hazmat: {
    type: 'hazmat',
    name: '化學災害／危害物質（HazMat）',
    shortName: '化災 HazMat',
    subtitle: '依《災害檢核表單》完整收錄 8 大階段',
    accentColor: '#F59E0B',
    sourceNote: '來源：災害檢核表單（化災救災版）',
    phases: [
      {
        id: 'hm-p1',
        orderLabel: '一',
        title: '抵達現場／資訊搜集',
        tasks: [
          {
            id: 'hm-1-1',
            title: '無線電回報',
            critical: true,
            details: [
              '1. 途中觀察回報',
              '2. 抵達現場回報',
              '3. 災害現場狀況回報',
            ],
          },
          {
            id: 'hm-1-2',
            title: '車輛停放',
            critical: true,
            details: [
              '1. 車輛停放位置考量車流方向、風向、初期防護距離等',
              '2. 擺放交通錐引導車流',
              '3. 夜間開啟警示燈',
            ],
          },
          {
            id: 'hm-1-3',
            title: '現場評估',
            details: [
              '1. 外圍評估（觀察災害現場、觀察煙等）',
              '2. 人車資源掌握及評估',
              '3. 關係人尋找',
            ],
          },
          {
            id: 'hm-1-4',
            title: '初期指揮',
            details: ['1. 擬定行動計畫', '2. 任務分配'],
          },
        ],
      },
      {
        id: 'hm-p2',
        orderLabel: '二',
        title: '請求支援',
        tasks: [
          {
            id: 'hm-2-1',
            title: '具體支援',
            critical: true,
            details: [
              '1. 請求除污棚到場',
              '2. 救災車組、功能車輛支援',
              '3. 請求專業單位到達現場支援',
              '4. 事業單位指派專人至現場協助',
            ],
          },
        ],
      },
      {
        id: 'hm-p3',
        orderLabel: '三',
        title: '區域建立',
        tasks: [
          {
            id: 'hm-3-1',
            title: '危害辨識',
            critical: true,
            details: [
              '1. 關係人提供',
              '2. 槽車形狀及外觀',
              '3. 外部標示',
              '4. 行動派遣 APP',
            ],
          },
          {
            id: 'hm-3-2',
            title: '劃定區域依據',
            details: [
              '1. 緊急應變指南（ERG）',
              '2. 安全資料表（SDS）',
              '3. 場所特性劃設',
              '4. 酸鹼試紙、五用氣體',
            ],
          },
          {
            id: 'hm-3-3',
            title: '劃定區域',
            critical: true,
            details: [
              '1. 警戒區建立（冷、暖、熱區）',
              '2. 區域規劃（指揮站、作業區、待命器材區、救護區、除污區及 RIT 小組建立）',
            ],
          },
          {
            id: 'hm-3-4',
            title: '安全管制',
            critical: true,
            details: [
              '1. 個人裝備是否完整（除污區需至少穿著作戰區次一級防護衣）',
              '2. 無線電是否暢通',
              '3. 繳交安全管制牌',
              '4. 紀錄氣量',
              '5. 確認任務',
            ],
          },
        ],
      },
      {
        id: 'hm-p4',
        orderLabel: '四',
        title: '穩定現場',
        tasks: [
          {
            id: 'hm-4-1',
            title: '降低危害濃度',
            details: ['1. 水霧防護', '2. 止漏'],
          },
          {
            id: 'hm-4-2',
            title: '限制危害範圍',
            details: ['1. 水霧防護', '2. 止漏', '3. 水帶圍堵'],
          },
        ],
      },
      {
        id: 'hm-p5',
        orderLabel: '五',
        title: '現場處置',
        tasks: [
          {
            id: 'hm-5-1',
            title: '滅火攻擊',
            details: ['1. 參考 ERG 或 SDS', '2. 建立適當水線'],
          },
          {
            id: 'hm-5-2',
            title: '泡沫攻擊',
            details: [
              '1. 參考 ERG 或 SDS',
              '2. 計算泡沫需求',
              '3. 建立適當水線',
            ],
          },
          {
            id: 'hm-5-3',
            title: '止漏、移槽',
            details: ['（不建議操作，需具專業技術）'],
          },
          {
            id: 'hm-5-4',
            title: '傷患脫困',
            details: ['1. 開創空間', '2. 傷患脫困（脫困作業、傷患保護）'],
          },
          {
            id: 'hm-5-5',
            title: '人命搜救',
            details: ['1. 檢傷分類', '2. 固定、搬運、傷患防護'],
          },
        ],
      },
      {
        id: 'hm-p6',
        orderLabel: '六',
        title: '保護性行動',
        tasks: [
          {
            id: 'hm-6-1',
            title: '全面疏散',
            details: ['1. 疏散範圍確認', '2. 訊息發布及引導'],
          },
          {
            id: 'hm-6-2',
            title: '就地避難',
            details: ['1. 就地避難範圍確認', '2. 訊息發布及引導'],
          },
        ],
      },
      {
        id: 'hm-p7',
        orderLabel: '七',
        title: '除污作業',
        tasks: [
          {
            id: 'hm-7-1',
            title: '人員除污',
            critical: true,
            details: [
              '1. 選用適當除污方式',
              '2. 除污安全管理',
              '3. 除污完整確認',
            ],
          },
          {
            id: 'hm-7-2',
            title: '患者除污',
            critical: true,
            details: [
              '1. 選用適當除污方式',
              '2. 隱私保護',
              '3. 患者脫除衣物',
              '4. 除污完整確認',
            ],
          },
          {
            id: 'hm-7-3',
            title: '緊急醫療',
            details: ['1. 患者後送', '2. 救護處置'],
          },
        ],
      },
      {
        id: 'hm-p8',
        orderLabel: '八',
        title: '現場復原',
        tasks: [
          {
            id: 'hm-8-1',
            title: '確認危害情形',
            critical: true,
            details: [
              '1. 氣體偵檢',
              '2. 酸鹼試紙',
              '3. 評估現場狀況或徵詢專家意見',
            ],
          },
          {
            id: 'hm-8-2',
            title: '人員清點、器材回收',
            details: [
              '1. 人員、裝備、器材清點',
              '2. 器材回收（注意風險管理）',
            ],
          },
          {
            id: 'hm-8-3',
            title: '簡易新聞發布',
            details: ['說明救災情形（前、中、後）'],
          },
        ],
      },
    ],
  },

  fire: {
    type: 'fire',
    name: '建築物火災（住宅／工廠火警）',
    shortName: '建築火災',
    subtitle: '火場 360° 評估、水源入室管制、滅火排煙與 RIT 標準流程',
    accentColor: '#F97316',
    phases: [
      {
        id: 'fire-p1',
        orderLabel: '一',
        title: '抵達現場／360° 環場評估',
        tasks: [
          {
            id: 'fire-1-1',
            title: '無線電初期回報',
            critical: true,
            details: [
              '1. 報到抵達、建築物樓層構造與用途（住宅/鐵皮/廠房）',
              '2. 回報火煙狀態（濃煙色澤、流速、出火樓層）',
              '3. 確認是否有人員受困與請求增援層級',
            ],
          },
          {
            id: 'fire-1-2',
            title: '360° 外圍勘查與關係人詢問',
            critical: true,
            details: [
              '1. 確認起火點、延燒方向與逃生出口位置',
              '2. 詢問關係人建築內部有無受困者、危險物品或太陽能/儲能設備',
              '3. 確認台電斷電與瓦斯截斷需求',
            ],
          },
        ],
      },
      {
        id: 'fire-p2',
        orderLabel: '二',
        title: '水源建立與安全管制',
        tasks: [
          {
            id: 'fire-2-1',
            title: '水源佔據與中繼送水',
            details: [
              '1. 佔據最近消防栓並回報水壓狀況',
              '2. 確認水箱車／水庫車中繼供水無虞',
            ],
          },
          {
            id: 'fire-2-2',
            title: '入室安全管制與 RIT 建立',
            critical: true,
            details: [
              '1. 落實安全管制站：繳交管制牌、紀錄 SCBA 氣壓與入室時間',
              '2. 確認無線電頻道、救命器開啟與熱顯像儀（TIC）攜帶',
              '3. 指派快速救援小組（RIT）於出入口待命',
            ],
          },
        ],
      },
      {
        id: 'fire-p3',
        orderLabel: '三',
        title: '滅火攻擊、搜救與排煙',
        tasks: [
          {
            id: 'fire-3-1',
            title: '人命搜救（初次／二次搜索）',
            critical: true,
            details: [
              '1. 優先搜索起火層及正上方樓層',
              '2. 執行房間搜索標記並即時回報搜救結果',
            ],
          },
          {
            id: 'fire-3-2',
            title: '水線部署與防護延燒',
            details: [
              '1. 部署攻擊水線壓制火勢並防範閃燃／爆燃徵兆',
              '2. 部署防護水線阻絕左右及上下樓層延燒',
            ],
          },
          {
            id: 'fire-3-3',
            title: '通風排煙協調',
            details: [
              '1. 與內部攻擊組同步確認後再執行正壓或自然排煙',
              '2. 持續以 TIC 監控熱點與結構安全',
            ],
          },
        ],
      },
      {
        id: 'fire-p4',
        orderLabel: '四',
        title: '殘火處理與復原',
        tasks: [
          {
            id: 'fire-4-1',
            title: '火勢控制／撲滅與殘火處理',
            details: [
              '1. 確認火勢控制與熄滅時間並向指揮中心回報',
              '2. 翻動陰燃物徹底降溫，以 TIC 複檢無復燃風險',
            ],
          },
          {
            id: 'fire-4-2',
            title: '人員清點、火調保全與復原',
            critical: true,
            details: [
              '1. 執行 PAR 全員清點並歸還安全管制牌',
              '2. 保留起火現場供火調人員勘查',
              '3. 補充氣瓶與清點器材裝備',
            ],
          },
        ],
      },
    ],
  },

  trc: {
    type: 'trc',
    name: '車禍救助／人命脫困（TRC）',
    shortName: '車禍救助',
    subtitle: '現場交通防護、車輛斷電穩固、空間開創與傷患脫困流程',
    accentColor: '#3B82F6',
    phases: [
      {
        id: 'trc-p1',
        orderLabel: '一',
        title: '現場安全與交通警戒',
        tasks: [
          {
            id: 'trc-1-1',
            title: '防禦性停車與車流引導',
            critical: true,
            details: [
              '1. 消防車斜停於來車方向建立安全工作區（Fend-off）',
              '2. 擺放交通錐、警示燈並通知警方協助封閉車道',
              '3. 確認現場有無漏油、起火風險並部署乾粉／泡沫防護水線',
            ],
          },
          {
            id: 'trc-1-2',
            title: '新能源車／油電車辨識',
            critical: true,
            details: [
              '1. 辨識車牌、車尾標誌及橙色高壓線束',
              '2. 確認車輛已置於 P 檔、熄火並將感應鑰匙移離車體 5 公尺以上',
            ],
          },
        ],
      },
      {
        id: 'trc-p2',
        orderLabel: '二',
        title: '車輛穩固與危害控制',
        tasks: [
          {
            id: 'trc-2-1',
            title: '車體三點以上穩固',
            critical: true,
            details: [
              '1. 墊木塊、輪擋或支撐柱完成車體穩固（防滑動、翻覆）',
              '2. 確認 12V 電瓶斷電（先拆負極）並留意未爆氣囊（SRS）位置',
            ],
          },
          {
            id: 'trc-2-2',
            title: '初期接觸與傷患評估',
            details: [
              '1. 派遣救護人員進入車內穩定頸椎、評估意識與生命徵象',
              '2. 確認受困部位（夾困／變形門體）以決定優先脫困方案',
            ],
          },
        ],
      },
      {
        id: 'trc-p3',
        orderLabel: '三',
        title: '破拆開創空間與脫困',
        tasks: [
          {
            id: 'trc-3-1',
            title: '玻璃管理與傷患遮蔽保護',
            details: [
              '1. 以透明保護布／硬盾覆蓋傷患與內部救護人員',
              '2. 依序移除強化玻璃與膠合前擋風玻璃',
            ],
          },
          {
            id: 'trc-3-2',
            title: '油壓破壞器材開創空間',
            critical: true,
            details: [
              '1. 剝除內飾確認高強度鋼樑、氣囊充氣瓶位置後再剪切',
              '2. 執行破門、掀頂或推展儀表板創造最大脫困通道',
              '3. 套設尖銳邊緣保護套防止二次割傷',
            ],
          },
          {
            id: 'trc-3-3',
            title: '傷患安全移出與救護交接',
            details: [
              '1. 依傷患狀況採長背板／脫困器材沿軸線平穩移出',
              '2. 完整交接受傷機轉與處置時間給後送救護車',
            ],
          },
        ],
      },
      {
        id: 'trc-p4',
        orderLabel: '四',
        title: '現場復原與解除管制',
        tasks: [
          {
            id: 'trc-4-1',
            title: '器材清點與路面安全移交',
            details: [
              '1. 清點油壓破壞組、墊木與人員無遺漏',
              '2. 確認無油漬火險後移交警方與拖吊單位接管',
            ],
          },
        ],
      },
    ],
  },

  usar: {
    type: 'usar',
    name: '水域／山域／地震倒塌搜救（USAR / SAR）',
    shortName: '特搜 SAR',
    subtitle: '環境危害評估、區域搜索標記、繩索／支撐穩固與人命脫困',
    accentColor: '#14B8A6',
    phases: [
      {
        id: 'usar-p1',
        orderLabel: '一',
        title: '災害評估與指揮建立',
        tasks: [
          {
            id: 'usar-1-1',
            title: '二次災害風險評估',
            critical: true,
            details: [
              '1. 評估餘震坍塌、落石、暴漲水流、失溫或漏電瓦斯風險',
              '2. 設定緊急撤離信號（哨音／無線電）與安全集結點',
            ],
          },
          {
            id: 'usar-1-2',
            title: '情報彙整與分區指派',
            details: [
              '1. 確認失聯／受困人數、最後目擊點（LKP）或建物結構圖',
              '2. 劃分搜索分區（Sector）並指派安全官監控',
            ],
          },
        ],
      },
      {
        id: 'usar-p2',
        orderLabel: '二',
        title: '裝備檢點與搜索作業',
        tasks: [
          {
            id: 'usar-2-1',
            title: '個人裝備與通訊雙重檢查',
            critical: true,
            details: [
              '1. 檢查水域激流裝備／山域定位（GPS、離線地圖）／頭盔與照明',
              '2. 確認無線電中繼頻道、備用電池與入區人員名冊',
            ],
          },
          {
            id: 'usar-2-2',
            title: '系統化搜索與 INSARAG 標記',
            details: [
              '1. 執行呼喊傾聽、聲納／生命探測器或搜救犬搜索',
              '2. 於建物出入口標記搜索單位、時間、危害與生還／罹難人數',
            ],
          },
        ],
      },
      {
        id: 'usar-p3',
        orderLabel: '三',
        title: '接近穩固、醫療與搬運脫困',
        tasks: [
          {
            id: 'usar-3-1',
            title: '結構支撐／繩索系統架設',
            critical: true,
            details: [
              '1. 倒塌現場完成支撐穩固後方可深度進入',
              '2. 高低所／溪谷架設雙繩系統並由安全官檢核固定點',
            ],
          },
          {
            id: 'usar-3-2',
            title: '受困接觸與擠壓症候群防範',
            details: [
              '1. 優先保暖、給氧與傷口處置',
              '2. 長時間壓困者移開重物前先通報醫療指導／預備輸液處置',
            ],
          },
          {
            id: 'usar-3-3',
            title: '搬運後送與交接',
            details: [
              '1. 使用籃式擔架（SKED/Stokes）固定後平穩搬運或吊掛',
              '2. 交接救護站或申請空勤直升機後送',
            ],
          },
        ],
      },
      {
        id: 'usar-p4',
        orderLabel: '四',
        title: '全員撤出與任務檢討',
        tasks: [
          {
            id: 'usar-4-1',
            title: '人員清點、裝備整備與 Hot Wash',
            critical: true,
            details: [
              '1. 核對所有入區搜救人員安全撤出與體能狀況',
              '2. 清點繩索、破拆、探測器材並記錄損耗與事後檢討',
            ],
          },
        ],
      },
    ],
  },
};

export const DISASTER_TYPE_LIST: DisasterType[] = [
  'ems',
  'hazmat',
  'fire',
  'trc',
  'usar',
];
