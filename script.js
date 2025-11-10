// إعدادات بوت التلقرام - غير هذه البيانات
const TELEGRAM_CONFIG = {
    BOT_TOKEN: '7102456321:AAH5m4kfjkdsfjksdfjksdflsjdfldsjflsdjf',
    CHAT_ID: '123456789',
    ENABLED: true // غير ل false إذا ما تريد إرسال تلقرام
};

// إدارة حالة التطبيق
const AppState = {
    currentTheme: 'default',
    isSubmitting: false,
    notifications: []
};

// دالة تغيير لون الثيم
function setThemeColor(color) {
    try {
        document.documentElement.style.setProperty('--primary-color', color);
        
        // توليد ألوان متناسقة تلقائياً
        const secondaryColor = lightenColor(color, 20);
        const accentColor = darkenColor(color, 10);
        const textColor = getContrastColor(color);
        
        document.documentElement.style.setProperty('--secondary-color', secondaryColor);
        document.documentElement.style.setProperty('--accent-color', accentColor);
        document.documentElement.style.setProperty('--text-color', textColor);
        
        // حفظ اللون المختار
        localStorage.setItem('themeColor', color);
        AppState.currentTheme = color;
        
        showNotification('تم تغيير اللون بنجاح!', 'success');
        
    } catch (error) {
        console.error('Error setting theme color:', error);
        showNotification('حدث خطأ في تغيير اللون', 'error');
    }
}

// دالة تفتيح اللون
function lightenColor(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, (num >> 16) + amt);
    const G = Math.min(255, (num >> 8 & 0x00FF) + amt);
    const B = Math.min(255, (num & 0x0000FF) + amt);
    return "#" + (
        0x1000000 +
        (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
        (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
        (B < 255 ? B < 1 ? 0 : B : 255)
    ).toString(16).slice(1);
}

// دالة تغميق اللون
function darkenColor(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, (num >> 16) - amt);
    const G = Math.max(0, (num >> 8 & 0x00FF) - amt);
    const B = Math.max(0, (num & 0x0000FF) - amt);
    return "#" + (
        0x1000000 +
        (R > 0 ? R : 0) * 0x10000 +
        (G > 0 ? G : 0) * 0x100 +
        (B > 0 ? B : 0)
    ).toString(16).slice(1);
}

// دالة للحصول على لون نص متناقض
function getContrastColor(hexcolor) {
    const r = parseInt(hexcolor.substr(1, 2), 16);
    const g = parseInt(hexcolor.substr(3, 2), 16);
    const b = parseInt(hexcolor.substr(5, 2), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#2c3e50' : '#ffffff';
}

// دالة إرسال الشكوى للتلقرام
async function sendComplaintToTelegram(formData) {
    if (!TELEGRAM_CONFIG.ENABLED) {
        console.log('Telegram disabled, form data:', formData);
        return true;
    }

    const message = `
🆕 *شكوى جديدة* 🆕

*الاسم:* ${formData.name}
*البريد:* ${formData.email}
*الجوال:* ${formData.phone || 'غير محدد'}
*الموضوع:* ${formData.subject}

*الرسالة:*
${formData.message}

*التاريخ:* ${new Date().toLocaleString('ar-SA')}
*اللون المختار:* ${AppState.currentTheme}
    `.trim();

    try {
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_CONFIG.BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                chat_id: TELEGRAM_CONFIG.CHAT_ID,
                text: message,
                parse_mode: 'Markdown'
            })
        });

        const result = await response.json();
        return result.ok;
    } catch (error) {
        console.error('Error sending to Telegram:', error);
        return false;
    }
}

// دالة إرسال البريد الإلكتروني (بديل)
async function sendComplaintEmail(formData) {
    // هذه دالة بديلة إذا ما تريد استخدام التلقرام
    const emailData = {
        service_id: 'your_service_id',
        template_id: 'your_template_id',
        user_id: 'your_user_id',
        template_params: {
            'name': formData.name,
            'email': formData.email,
            'phone': formData.phone,
            'subject': formData.subject,
            'message': formData.message
        }
    };

    try {
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(emailData)
        });
        
        return response.ok;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
}

// دالة التحقق من صحة البيانات
function validateFormData(formData) {
    const errors = [];

    // التحقق من الاسم
    if (!formData.name.trim() || formData.name.length < 2) {
        errors.push('الاسم يجب أن يكون至少 حرفين');
    }

    // التحقق من البريد الإلكتروني
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
        errors.push('البريد الإلكتروني غير صحيح');
    }

    // التحقق من الموضوع
    if (!formData.subject) {
        errors.push('يرجى اختيار موضوع الشكوى');
    }

    // التحقق من الرسالة
    if (!formData.message.trim() || formData.message.length < 10) {
        errors.push('الرسالة يجب أن تكون至少 10 أحرف');
    }

    return errors;
}

// دالة عرض الإشعارات
function showNotification(message, type = 'info') {
    const notification = {
        id: Date.now(),
        message,
        type,
        timestamp: new Date()
    };

    AppState.notifications.push(notification);
    renderNotifications();
    
    // إزالة الإشعار تلقائياً بعد 5 ثواني
    setTimeout(() => {
        removeNotification(notification.id);
    }, 5000);
}

// دالة عرض الإشعارات في الواجهة
function renderNotifications() {
    let container = document.getElementById('notifications-container');
    
    if (!container) {
        container = document.createElement('div');
        container.id = 'notifications-container';
        container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            max-width: 400px;
        `;
        document.body.appendChild(container);
    }

    container.innerHTML = AppState.notifications.map(notif => `
        <div class="notification ${notif.type}" style="
            background: ${getNotificationColor(notif.type)};
            color: white;
            padding: 1rem;
            margin-bottom: 0.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideInRight 0.3s ease;
        ">
            <strong>${getNotificationIcon(notif.type)} ${notif.message}</strong>
        </div>
    `).join('');
}

// دالة إزالة الإشعار
function removeNotification(id) {
    AppState.notifications = AppState.notifications.filter(notif => notif.id !== id);
    renderNotifications();
}

// دالة الحصول على لون الإشعار
function getNotificationColor(type) {
    const colors = {
        success: '#27ae60',
        error: '#e74c3c',
        warning: '#f39c12',
        info: '#3498db'
    };
    return colors[type] || colors.info;
}

// دالة الحصول على أيقونة الإشعار
function getNotificationIcon(type) {
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    return icons[type] || icons.info;
}

// دالة إدارة حالة التحميل
function setLoadingState(isLoading) {
    AppState.isSubmitting = isLoading;
    
    const submitBtns = document.querySelectorAll('button[type="submit"]');
    submitBtns.forEach(btn => {
        const text = btn.querySelector('#submitText');
        const spinner = btn.querySelector('#loadingSpinner');
        
        if (text && spinner) {
            text.style.display = isLoading ? 'none' : 'block';
            spinner.style.display = isLoading ? 'block' : 'none';
        }
        
        btn.disabled = isLoading;
    });
}

// دالة تعقب الأحداث
function trackEvent(eventName, data = {}) {
    if (typeof gtag !== 'undefined') {
        gtag('event', eventName, data);
    }
    
    console.log(`Event: ${eventName}`, data);
}

// معالجة إرسال الفورم
function handleFormSubmit(e) {
    e.preventDefault();
    
    if (AppState.isSubmitting) {
        showNotification('جاري إرسال الرسالة السابقة...', 'warning');
        return;
    }
    
    const form = e.target;
    const messageDiv = document.getElementById('formMessage');
    
    // جمع بيانات الفورم
    const formData = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        subject: document.getElementById('subject').value,
        message: document.getElementById('message').value
    };
    
    // التحقق من صحة البيانات
    const errors = validateFormData(formData);
    if (errors.length > 0) {
        messageDiv.innerHTML = `
            <div class="form-error">
                <strong>يرجى تصحيح الأخطاء التالية:</strong>
                <ul style="margin-top: 0.5rem; padding-right: 1rem;">
                    ${errors.map(error => `<li>${error}</li>`).join('')}
                </ul>
            </div>
        `;
        return;
    }
    
    // بدء حالة التحميل
    setLoadingState(true);
    messageDiv.innerHTML = '';
    
    // إرسال البيانات
    sendComplaintToTelegram(formData)
        .then(success => {
            if (success) {
                messageDiv.innerHTML = `
                    <div class="form-success">
                        ✅ تم إرسال شكواك بنجاح! سنرد عليك في أقرب وقت.
                    </div>
                `;
                form.reset();
                trackEvent('complaint_submitted', formData);
                showNotification('تم إرسال الشكوى بنجاح', 'success');
            } else {
                throw new Error('فشل في إرسال الرسالة');
            }
        })
        .catch(error => {
            console.error('Submission error:', error);
            messageDiv.innerHTML = `
                <div class="form-error">
                    ❌ حدث خطأ في الإرسال. يرجى المحاولة مرة أخرى أو الاتصال بنا مباشرة.
                </div>
            `;
            showNotification('فشل في إرسال الشكوى', 'error');
        })
        .finally(() => {
            setLoadingState(false);
            
            // إخفاء الرسالة بعد 5 ثواني
            setTimeout(() => {
                messageDiv.innerHTML = '';
            }, 5000);
        });
}

// تهيئة التطبيق
function initApp() {
    console.log('🚀 Initializing Smooth Theme App...');
    
    // تحميل اللون المحفوظ
    const savedColor = localStorage.getItem('themeColor');
    if (savedColor) {
        setThemeColor(savedColor);
        document.getElementById('customColor').value = savedColor;
    }
    
    // إعداد مستمعي الأحداث
    setupEventListeners();
    
    // إعداد تأثيرات التمرير
    setupScrollEffects();
    
    // إعداد التحقق من الفورم
    setupFormValidation();
    
    console.log('✅ App initialized successfully!');
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // تأثيرات البطاقات
    document.querySelectorAll('.feature-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });

    // التمرير السلس
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // إرسال الفورم
    const complaintForm = document.getElementById('complaintForm');
    if (complaintForm) {
        complaintForm.addEventListener('submit', handleFormSubmit);
    }

    // تأثيرات التحميل
    window.addEventListener('load', function() {
        document.body.style.opacity = '0';
        document.body.style.transition = 'opacity 0.5s ease';
        
        setTimeout(() => {
            document.body.style.opacity = '1';
        }, 100);
    });
}

// إعداد تأثيرات التمرير
function setupScrollEffects() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'fadeInUp 0.6s ease forwards';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // مراقبة العناصر للظهور عند التمرير
    document.querySelectorAll('.feature-card, .complaint-form, .about-content, .contact-content').forEach(el => {
        el.style.opacity = '0';
        observer.observe(el);
    });
}

// إعداد التحقق من الفورم
function setupFormValidation() {
    const formInputs = document.querySelectorAll('#complaintForm input, #complaintForm textarea, #complaintForm select');
    
    formInputs.forEach(input => {
        input.addEventListener('input', function() {
            const isValid = this.checkValidity();
            this.style.borderColor = isValid ? 'var(--secondary-color)' : 'var(--accent-color)';
            
            // إضافة تأثير اهتزاز للأخطاء
            if (!isValid && this.value) {
                this.style.animation = 'shake 0.5s ease';
                setTimeout(() => {
                    this.style.animation = '';
                }, 500);
            }
        });
        
        // التحقق عند فقدان التركيز
        input.addEventListener('blur', function() {
            if (!this.checkValidity() && this.value) {
                this.style.borderColor = 'var(--accent-color)';
            }
        });
    });
}

// تأثير اهتزاز للتحقق
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);

// تصدير الدوال للاستخدام الخارجي
window.ThemeManager = {
    setThemeColor,
    lightenColor,
    darkenColor,
    showNotification,
    initApp
};

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', initApp);

// التعامل مع أخطاء التحميل
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
    showNotification('حدث خطأ في التطبيق', 'error');
});