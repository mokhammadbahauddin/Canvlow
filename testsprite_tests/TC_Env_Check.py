"""
TestSprite: Environment Configuration Checker
Verifies that all required environment variables are configured correctly.
"""
import os
import sys

def check_env():
    print("=" * 60)
    print("ENVIRONMENT CONFIGURATION CHECKER")
    print("=" * 60)
    
    # Define required variables and their descriptions
    required_vars = {
        "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY": {
            "desc": "Clerk Authentication (Public Key)",
            "url": "https://dashboard.clerk.com/last-active?path=api-keys",
            "prefix": "pk_",
        },
        "CLERK_SECRET_KEY": {
            "desc": "Clerk Authentication (Secret Key)", 
            "url": "https://dashboard.clerk.com/last-active?path=api-keys",
            "prefix": "sk_",
        },
        "NEXT_PUBLIC_SUPABASE_URL": {
            "desc": "Supabase Database URL",
            "url": "https://supabase.com/dashboard",
            "prefix": "https://",
        },
        "NEXT_PUBLIC_SUPABASE_ANON_KEY": {
            "desc": "Supabase Anonymous Key",
            "url": "https://supabase.com/dashboard",
            "prefix": "eyJ",
        },
    }
    
    # Read .env.local file
    env_file_path = os.path.join(os.path.dirname(__file__), "..", ".env.local")
    
    env_vars = {}
    if os.path.exists(env_file_path):
        print(f"\n[OK] Found .env.local file")
        with open(env_file_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    env_vars[key.strip()] = value.strip()
    else:
        print(f"\n[ERROR] .env.local file not found!")
        print(f"        Create it at: {os.path.abspath(env_file_path)}")
        return False
    
    # Check each required variable
    all_valid = True
    print("\n--- Checking Required Variables ---\n")
    
    for var_name, config in required_vars.items():
        value = env_vars.get(var_name, "")
        
        if not value:
            print(f"[MISSING] {var_name}")
            print(f"          Description: {config['desc']}")
            print(f"          Get it from: {config['url']}")
            all_valid = False
        elif value.startswith(config.get("prefix", "")) or "..." in value or value == f"{config.get('prefix', '')}...":
            if "..." in value or len(value) < 10:
                print(f"[PLACEHOLDER] {var_name}")
                print(f"              Value appears to be a placeholder template")
                print(f"              Get real key from: {config['url']}")
                all_valid = False
            else:
                print(f"[OK] {var_name}")
                print(f"     Value: {value[:15]}..." if len(value) > 15 else f"     Value: {value}")
        else:
            print(f"[OK] {var_name}")
            print(f"     Value: {value[:15]}..." if len(value) > 15 else f"     Value: {value}")
    
    print("\n" + "=" * 60)
    if all_valid:
        print("ALL CHECKS PASSED - Environment is correctly configured!")
    else:
        print("SOME CHECKS FAILED - Please fix the issues above")
        print("\nTo fix Clerk keys:")
        print("1. Go to https://dashboard.clerk.com")
        print("2. Create an account or sign in")
        print("3. Create a new application")
        print("4. Go to API Keys section")
        print("5. Copy the Publishable key and Secret key")
        print("6. Add them to your .env.local file:")
        print("   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...")
        print("   CLERK_SECRET_KEY=sk_test_...")
    print("=" * 60)
    
    return all_valid

if __name__ == "__main__":
    success = check_env()
    sys.exit(0 if success else 1)
