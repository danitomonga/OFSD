import os

postgre_local_base = "postgresql://postgres:username@localhost/salons"
    
class TestingConfig():
        
        TESTING = True
        SECRET_KEY = os.environ.get('SECRET_KEY') or 'testing-secret-key-minimum-32-bytes-long-required-securely'
        SQLALCHEMY_DATABASE_URI = "postgresql://postgres:username@localhost/offsho_test"
        
        # Email configuration
        MAIL_SERVER = 'smtp.gmail.com'
        MAIL_PORT = 587
        MAIL_USE_TLS = True
        MAIL_USE_SSL = False
        MAIL_USERNAME = os.environ.get('MAIL_USERNAME') or 'test@example.com'
        MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD') or 'test-password'
        MAIL_DEFAULT_SENDER = 'test@example.com'
        
        
class DevelopmentConfig():
        SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-minimum-32-bytes-long-required-for-secure-jwt'
        SQLALCHEMY_DATABASE_URI = "postgresql://postgres:username@localhost/offshow_dev"
        DEBUG = True
        DEVELOPMENT = True      
        
        # Email configuration
        # MAIL_SERVER = 'smtp.office365.com' 
        # MAIL_PORT = 587
        # MAIL_USE_TLS = True
        # MAIL_USE_SSL = False
        # MAIL_USERNAME = os.environ.get('MAIL_USERNAME') or 'info@aib-axysafrica.com'
        # MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD') or 'P!537016130845at'
        # MAIL_DEFAULT_SENDER = 'info@aib-axysafrica.com'
        MAIL_SERVER = 'smtp.gmail.com'
        MAIL_PORT = 587
        MAIL_USE_TLS = True
        MAIL_USERNAME = 'danitomonga@gmail.com'
        # Use the 16-character App Password here, NOT your login password
        MAIL_PASSWORD = 'auhs lbzw xmko fduh' 
        MAIL_DEFAULT_SENDER = 'danitomonga@gmail.com'
        
class ProductionConfig():
        
        SECRET_KEY = os.environ.get('SECRET_KEY') or 'prod-secret-key-minimum-32-bytes-long-required-for-secure-jwt-operations'
        DEBUG = False
        SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URI")
        
        # Email configuration
        MAIL_SERVER = os.environ.get('MAIL_SERVER') or 'smtp.gmail.com'
        MAIL_PORT = int(os.environ.get('MAIL_PORT', 587))
        MAIL_USE_TLS = os.environ.get('MAIL_USE_TLS', 'True').lower() == 'true'
        MAIL_USE_SSL = os.environ.get('MAIL_USE_SSL', 'False').lower() == 'true'
        MAIL_USERNAME = os.environ.get('MAIL_USERNAME')
        MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD')
        MAIL_DEFAULT_SENDER = os.environ.get('MAIL_DEFAULT_SENDER') or 'info@aib-axysafrica.com'

# postgresql://salonapi_user:UDCYfmsCp7DYWk2ar4ssjzYGfGmjJf31@dpg-d0tvqoadbo4c73a7qpog-a/salonapi