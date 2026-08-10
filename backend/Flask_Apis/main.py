from mongo_connection import MongoDBHandler
from flask import request,Flask,jsonify
from flask_cors import CORS
app=Flask(__name__)
CORS(app)
db_handler=MongoDBHandler()

@app.route('/records',methods=["GET"])
def getallrecords():
    data=db_handler.fetch_all()
    return jsonify(data)

if __name__ == '__main__':
    app.run(debug=True,port=5000)







# db_handler=MongoDBHandler()
# data=db_handler.fetch_all()
# for i in data:
#     print(i['_id']['$oid'])
