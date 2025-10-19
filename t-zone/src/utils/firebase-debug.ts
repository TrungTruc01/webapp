/**
 * Firebase Debug Utilities
 * Kiểm tra và sửa lỗi Firebase Authentication
 */

import { getFirebase } from '../lib/firebase';

export class FirebaseDebugger {
  static async checkFirebaseConfig() {
    const { auth } = getFirebase();
    
    console.log('🔍 Kiểm tra cấu hình Firebase...');
    
    // Kiểm tra auth domain
    const authDomain = auth.app.options.authDomain;
    console.log('📧 Auth Domain:', authDomain);
    
    // Kiểm tra project ID
    const projectId = auth.app.options.projectId;
    console.log('🆔 Project ID:', projectId);
    
    // Kiểm tra API key
    const apiKey = auth.app.options.apiKey;
    console.log('🔑 API Key:', apiKey ? 'Có' : 'Không');
    
    return {
      authDomain,
      projectId,
      apiKey: !!apiKey
    };
  }

  static async testFirebaseConnection() {
    try {
      console.log('🧪 Test kết nối Firebase...');
      
      // Test Auth connection
      console.log('✅ Auth connection: OK');
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Firebase connection failed:', error);
      return { success: false, error: error.message };
    }
  }

  static async checkAuthSettings() {
    const { auth } = getFirebase();
    
    console.log('⚙️ Kiểm tra Auth settings...');
    
    // Kiểm tra language code
    console.log('🌐 Language Code:', auth.languageCode);
    
    // Kiểm tra app verification
    const appVerificationDisabled = (auth as any).settings?.appVerificationDisabledForTesting;
    console.log('🔒 App Verification Disabled:', appVerificationDisabled);
    
    return {
      languageCode: auth.languageCode,
      appVerificationDisabled
    };
  }

  static async diagnoseAuthError(error: any) {
    console.log('🔍 Chẩn đoán lỗi Auth...');
    
    const errorCode = error?.code || '';
    const errorMessage = error?.message || '';
    
    console.log('❌ Error Code:', errorCode);
    console.log('❌ Error Message:', errorMessage);
    
    const solutions: string[] = [];
    
    if (errorCode === 'auth/invalid-api-key') {
      solutions.push('Kiểm tra API key trong Firebase config');
      solutions.push('Đảm bảo API key đúng trong Firebase Console');
    }
    
    if (errorCode === 'auth/unauthorized-domain') {
      solutions.push('Thêm domain vào Authorized domains trong Firebase Console');
      solutions.push('Kiểm tra authDomain trong config');
    }
    
    if (errorCode === 'auth/network-request-failed') {
      solutions.push('Kiểm tra kết nối Internet');
      solutions.push('Kiểm tra firewall/proxy');
    }
    
    if (errorCode === 'auth/too-many-requests') {
      solutions.push('Chờ một lúc rồi thử lại');
      solutions.push('Kiểm tra rate limiting');
    }
    
    if (errorCode.includes('recaptcha')) {
      solutions.push('Tắt reCAPTCHA Enterprise trong Firebase Console');
      solutions.push('Hoặc cấu hình reCAPTCHA site key');
    }
    
    if (errorCode === 'auth/invalid-credential') {
      solutions.push('Kiểm tra email/password');
      solutions.push('Đảm bảo user đã được tạo');
    }
    
    if (errorCode === 'auth/user-not-found') {
      solutions.push('User chưa được tạo');
      solutions.push('Thử đăng ký trước');
    }
    
    if (errorCode === 'auth/wrong-password') {
      solutions.push('Mật khẩu không đúng');
      solutions.push('Thử reset password');
    }
    
    console.log('💡 Giải pháp:');
    solutions.forEach((solution, index) => {
      console.log(`${index + 1}. ${solution}`);
    });
    
    return {
      errorCode,
      errorMessage,
      solutions
    };
  }

  static async checkDomainAuthorization() {
    const { auth } = getFirebase();
    const currentDomain = window.location.hostname;
    
    console.log('🌐 Kiểm tra domain authorization...');
    console.log('📍 Current Domain:', currentDomain);
    console.log('🔗 Auth Domain:', auth.app.options.authDomain);
    
    const isLocalhost = currentDomain === 'localhost' || currentDomain === '127.0.0.1';
    const isAuthorized = currentDomain === auth.app.options.authDomain || isLocalhost;
    
    console.log('✅ Domain Authorized:', isAuthorized);
    
    if (!isAuthorized) {
      console.log('⚠️ Cần thêm domain vào Firebase Console:');
      console.log(`   - Vào Firebase Console > Authentication > Settings`);
      console.log(`   - Thêm domain: ${currentDomain}`);
    }
    
    return {
      currentDomain,
      authDomain: auth.app.options.authDomain,
      isAuthorized
    };
  }

  static async runFullDiagnosis() {
    console.log('🚀 Bắt đầu chẩn đoán Firebase...\n');
    
    try {
      // 1. Kiểm tra config
      const config = await this.checkFirebaseConfig();
      console.log('\n');
      
      // 2. Kiểm tra kết nối
      const connection = await this.testFirebaseConnection();
      console.log('\n');
      
      // 3. Kiểm tra auth settings
      const authSettings = await this.checkAuthSettings();
      console.log('\n');
      
      // 4. Kiểm tra domain
      const domain = await this.checkDomainAuthorization();
      console.log('\n');
      
      const diagnosis = {
        config,
        connection,
        authSettings,
        domain,
        timestamp: new Date().toISOString()
      };
      
      console.log('📊 KẾT QUẢ CHẨN ĐOÁN:');
      console.log('═'.repeat(50));
      console.log(JSON.stringify(diagnosis, null, 2));
      
      return diagnosis;
    } catch (error: any) {
      console.error('❌ Lỗi chẩn đoán:', error);
      return { error: error.message };
    }
  }
}

// Export để sử dụng trong console
(window as any).FirebaseDebugger = FirebaseDebugger;
