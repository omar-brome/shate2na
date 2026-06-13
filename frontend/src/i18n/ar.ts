import en from './en';

// Typed against the English dictionary so both files always mirror key-for-key.
const ar: typeof en = {
  app_name: 'شاطئنا',
  tagline: 'دليلك للشواطئ اللبنانية',
  explore_beaches: 'اكتشف الشواطئ',
  open_map: 'افتح الخريطة',
  write_review: 'اكتب تقييم',

  crowd_levels: {
    empty: 'فاضي',
    quiet: 'هادي',
    moderate: 'متوسط',
    busy: 'مزحوم',
    packed: 'ممتلئ',
  },

  regions: {
    north: 'شمال لبنان',
    mount_lebanon: 'جبل لبنان',
    beirut: 'بيروت',
    south: 'جنوب لبنان',
  },

  amenities: {
    parking: 'موقف سيارات',
    showers: 'دوشات',
    toilets: 'حمامات',
    restaurants: 'مطاعم',
    cafes: 'كافيهات',
    sun_beds: 'كراسي شمسية',
    water_sports: 'رياضات مائية',
    lifeguard: 'منقذ',
    pet_friendly: 'يسمح بالحيوانات',
    family_friendly: 'مناسب للعائلات',
  },

  nav: {
    beaches: 'الشواطئ',
    map: 'الخريطة',
    top_rated: 'الأعلى تقييماً',
  },

  home: {
    stats_beaches: 'شاطئ',
    stats_reviews: 'تقييم',
    stats_regions: 'مناطق',
    featured: 'شواطئ مميّزة',
  },

  list: {
    search_placeholder: 'دوّر على شاطئ...',
    filters: 'فلاتر',
    region: 'المنطقة',
    all_regions: 'كل المناطق',
    entrance_fee: 'رسم الدخول',
    all: 'الكل',
    free: 'مجاني',
    paid: 'مدفوع',
    min_rating: 'أقل تقييم',
    amenities_label: 'الخدمات',
    apply: 'تطبيق',
    clear: 'مسح',
    no_results: 'ما لقينا شواطئ بهالمواصفات',
    title: 'الشواطئ',
    top_rated_title: 'الأعلى تقييماً',
  },

  detail: {
    about: 'عن الشاطئ',
    amenities: 'الخدمات',
    location: 'الموقع',
    reviews: 'التقييمات',
    no_reviews: 'ما في تقييمات بعد — كن أول واحد يخبرنا عن تجربتك!',
    cleanliness: 'النظافة',
    water_quality: 'جودة المياه',
    crowd_level: 'الازدحام',
    free: 'مجاني',
    paid: 'مدفوع',
    unknown: 'غير معروف',
    public: 'عام',
    private: 'خاص',
    load_more: 'عرض المزيد',
    reviews_count: 'تقييم',
  },

  review: {
    title: 'اكتب تقييم',
    display_name: 'اسمك',
    display_name_placeholder: 'مثلاً: رامي من بيروت',
    visit_date: 'تاريخ الزيارة',
    overall_rating: 'التقييم العام',
    cleanliness: 'النظافة',
    water_quality: 'جودة المياه',
    crowd_level: 'قدّيش كان في عالم؟',
    comment: 'تعليق',
    comment_placeholder: 'خبّرنا عن يومك عالشط...',
    submit: 'إرسال التقييم',
    submitting: 'عم نرسل...',
    success_title: 'يسلمو!',
    success_message: 'وصل تقييمك بنجاح، شكراً إلك!',
    back_to_beach: 'رجوع للشاطئ',
    error_name_required: 'رجاءً اكتب اسمك (حرفين عالأقل)',
    error_rating_required: 'رجاءً اختار التقييم العام',
    error_failed: 'صار في خطأ، جرّب مرة تانية.',
  },

  common: {
    loading: 'عم نحمّل...',
    error: 'صار في خطأ',
    retry: 'إعادة المحاولة',
    back: 'رجوع',
    view_beach: 'شوف الشاطئ',
    theme: 'المظهر',
    light: 'فاتح',
    dark: 'داكن',
  },
};

export default ar;
