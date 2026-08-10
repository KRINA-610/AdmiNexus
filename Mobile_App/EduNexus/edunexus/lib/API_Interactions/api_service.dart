// File: lib/API_Interactions/api_service.dart
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ApiService {
  final String apiUrl = kIsWeb
      ? "http://localhost:5000/records"
      : "http://10.0.2.2:5000/records"; // Use 10.0.2.2 for Android emulator

  Future<List<dynamic>> fetchRecords() async {
    final client = http.Client();
    try {
      final response = await client
          .get(Uri.parse(apiUrl))
          .timeout(Duration(seconds: 10));

      if (response.statusCode == 200) {
        final List<dynamic> decodedData = json.decode(response.body);

        if (decodedData.isEmpty) {
          throw Exception("No records found.");
        }

        // Sorting records by institution_name (handling null values)
        decodedData.sort((a, b) => (a['institution_name']?.toString() ?? "")
            .compareTo(b['institution_name']?.toString() ?? ""));

        return decodedData;
      } else {
        throw Exception(
            "Failed to load records (Status: ${response.statusCode})");
      }
    } on SocketException {
      throw Exception("No internet connection. Please check your network.");
    } on FormatException {
      throw Exception("Invalid response format. The server might be down.");
    } finally {
      client.close();
    }
  }
}

// import 'dart:convert';
// import 'dart:io';
// import 'package:http/http.dart' as http;
// import 'package:flutter/foundation.dart';
//
// class ApiService {
//   final String apiUrl = kIsWeb
//       ? "http://localhost:5000/records"
//       : "http://10.0.2.2:5000/records"; // Use 10.0.2.2 for Android emulator
//
//   Future<List<dynamic>> fetchRecords() async {
//     try {
//       final response = await http.get(Uri.parse(apiUrl));
//
//       if (response.statusCode == 200) {
//         final List<dynamic> decodedData = json.decode(response.body);
//
//         if (decodedData.isEmpty) {
//           throw Exception("No records found.");
//         }
//
//         // Sorting records by institution_name (handling null values)
//         decodedData.sort((a, b) =>
//             (a['institution_name']?.toString() ?? "").compareTo(b['institution_name']?.toString() ?? ""));
//
//         return decodedData;
//       } else {
//         throw Exception("Failed to load records (Status: ${response.statusCode})");
//       }
//     } on SocketException {
//       throw Exception("No internet connection. Please check your network.");
//     } on FormatException {
//       throw Exception("Invalid response format. The server might be down.");
//     } catch (e) {
//       throw Exception("Error fetching records: $e");
//     }
//   }
// }
//
// // import 'dart:convert';
// // import 'package:http/http.dart' as http;
// // import 'dart:io';
// // import 'package:flutter/foundation.dart';
// // class ApiService {
// //
// //   late String apiUrl; // Use 10.0.2.2 for emulator
// //   ApiService(){
// //     if(kIsWeb){
// //       apiUrl="http://localhost:5000/records";
// //     }
// //     else if(Platform.isAndroid){
// //       apiUrl="http://10.0.2.2:5000/records";
// //     }
// //     else{
// //       apiUrl="http://10.0.2.2:5000/records";
// //     }
// //   }
// //   Future<List<dynamic>> fetchRecords() async {
// //     try {
// //       final response = await http.get(Uri.parse(apiUrl));
// //
// //       if (response.statusCode == 200) {
// //         final data=json.decode(response.body);
// //         data.sort();
// //         return data;
// //       } else {
// //         throw Exception("Failed to load records");
// //       }
// //     } catch (e) {
// //       print("Error fetching records: $e");
// //       return [];
// //     }
// //   }
// // }
// //
// // // import 'dart:convert';
// // // import 'package:http/http.dart' as http;
// // //
// // // class ApiService {
// // //   final String apiUrl = "http://10.0.2.2:5000/records"; // Flask API URL
// // //
// // //   Future<List<dynamic>> fetchRecords() async {
// // //     try {
// // //       final response = await http.get(Uri.parse(apiUrl));
// // //
// // //       if (response.statusCode == 200) {
// // //         return json.decode(response.body); // Convert JSON to List
// // //       } else {
// // //         throw Exception("Failed to load data: ${response.statusCode}");
// // //       }
// // //     } catch (e) {
// // //       print("Error: $e");
// // //       return [];
// // //     }
// // //   }
// // // }
