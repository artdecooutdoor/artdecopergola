# ArtDeco • Sifariş kabineti

ABŞ üçün /en-us/account/, Kanada üçün /en-ca/account/ və /fr-ca/account/ işləyir. Lokal və önbaxış domenlərində yalnız nümunə var. Brauzer son sınaq sifarişinin məhsul seçimini həmin vərəq açıq qaldığı müddətdə saxlayır.

## Canlı mühit

1. Cloudflare D1 bazasında orders.sql faylını icra edin. Cloudflare Pages layihəsinin production mühitinə bazanı ORDERS adı ilə bağlayın. Wrangler ilə yerləşdirmə zamanı eyni binding-i wrangler.jsonc konfiqurasiyasının d1_databases bölməsinə əlavə edin.
2. Cloudflare-də RESEND_API_KEY sirrini, təsdiqlənmiş FROM_EMAIL göndərənini və ADMIN_EMAIL ünvanını təyin edin. Açarları repozitoriyaya qoymayın.
3. /api/account və /api/order üçün keşləməni söndürün, e-poçt göndərişləri üçün sorğu limitlərini yoxlayın. Saxlanılan sifarişlərin məxfilik və silinmə qaydalarını şirkətlə təsdiqləyin.
4. Yerləşdirmədən sonra iki test poçtu ilə sifariş yaradın. Hər müştəriyə yalnız öz sorğularının göstərildiyini yoxlayın. Giriş keçidi 15 dəqiqə, sessiya 24 saat qüvvədədir. Əvvəlki məktublar avtomatik idxal olunmur.
5. Baza qoşulmayıbsa sorğular əvvəlki kimi e-poçtla göndərilir, kabinetə giriş bağlı qalır. Sorğu bazada yazıldıqdan sonra bildiriş uğursuz olarsa məlumat bazada qalır. Eyni sorğu nömrəsi ilə təkrar göndəriş ikinci qeyd yaratmır.

## Statusun yenilənməsi

Saytda /orders-admin/ bölməsinə daxil olun. Giriş keçidi ORDER_ADMIN_EMAIL ünvanına, bu dəyişən təyin edilməyibsə artdeco.can@gmail.com ünvanına gəlir. Keçid 10 dəqiqə, sessiya 4 saat qüvvədədir. Adi müştəri sessiyası panelə giriş vermir.

Sifarişi seçin, yeni mərhələni və müştəri üçün qısa qeydi yazın. Göndərişdə daşıyıcı, izləmə kodu və tarixi əlavə edin. Dəyişikliyi təsdiq etdikdə bildiriş ingiliscə və ya fransızca Resend-ə ötürülür. Qeyd tərcümə olunmur. Resend qəbulu məktubun çatdığını təsdiqləmir. Uğursuz bildirişləri paneldə təkrar göndərin. SQL ilə dəyişiklik edildikdə avtomatik göndəriş işləmir, növbədəki məktubu paneldən göndərin.

Səlahiyyətli əməkdaş Cloudflare D1 konsolunda kit_orders cədvəlində sifariş kodunu yoxlayır. Aşağıdakı nümunədə kodu və məlumatları faktiki sifarişlə əvəz edin.

    node tracking.mjs AD-12345678-ABCD shipped "Left port" "Carrier name" "ABC123" "2027-04-01"

Bu əmr yalnız SQL mətni hazırlayır. Nəticəni yoxlayıb müvafiq D1 konsolunda icra edin. Qeyd müştəriyə görünür. Şəxsi daxili şərhləri yazmayın. Yenilikləri görmək üçün kabinet səhifəsini yeniləyin.

Ardıcıllıq review → quoted → approved → building → shipped → delivered. Ləğv üçün cancelled seçin. Daşıyıcının hər yeni məlumatı üçün shipped qeydi əlavə edin. Təxmini tarix YYYY-MM-DD formatındadır. Statuslar ödəniş təsdiqi sayılmır.

## Lokal yoxlama

    node test-account.mjs

Node 24 ilə yaddaşdakı SQLite bazasını və imitasiya edilən poçt xidmətini istifadə edir.
