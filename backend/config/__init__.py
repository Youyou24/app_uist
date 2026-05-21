# Config package

# Permet d'utiliser PyMySQL comme remplaçant de mysqlclient sur Windows
# (mysqlclient nécessite Visual Studio Build Tools, PyMySQL est pur Python).
# Si mysqlclient est déjà installé, l'import ci-dessous échoue silencieusement.
try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:
    pass
