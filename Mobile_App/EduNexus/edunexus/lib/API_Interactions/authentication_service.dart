import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:encrypted_shared_preferences/encrypted_shared_preferences.dart';
import 'package:flutter/foundation.dart';

class AuthService {
  final String baseUrl =
      kIsWeb ? "http://localhost:5001/" : "http://10.0.2.2:5001/";

  // Initialize the encrypted shared preferences instance.
  final EncryptedSharedPreferences _securePrefs = EncryptedSharedPreferences();

  // Sign up method: sends a POST request to /signup and, on success,
  // stores the returned user_id in encrypted shared preferences.
  Future<String> signUP(String email, String password) async {
    final client = http.Client();
    try {
      final response = await client.post(
        Uri.parse('$baseUrl/signup'),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({"email": email, "password": password}),
      );
      final data = jsonDecode(response.body);
      if (response.statusCode == 201) {
        // Save the user_id securely.
        await _securePrefs.setString("user_id", data['user_id']);
        return data['message'];
      } else {
        throw Exception(data['error']);
      }
    } on SocketException {
      throw Exception("No internet connection. Please check your network.");
    } on FormatException {
      throw Exception("Invalid response format. The server might be down.");
    } finally {
      client.close();
    }
  }

  // Login method: sends a POST request to /login and, if successful,
  // stores the user_id securely.
  Future<String> login(String email, String password) async {
    final client = http.Client();
    try {
      final response = await client.post(
        Uri.parse('$baseUrl/login'),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({"email": email, "password": password}),
      );
      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        // Save the user_id securely for session management.
        await _securePrefs.setString("user_id", data['user_id']);
        return data['message'];
      } else {
        throw Exception(data['error']);
      }
    } on SocketException {
      throw Exception("No internet connection. Please check your network.");
    } on FormatException {
      throw Exception("Invalid response format. The server might be down.");
    } finally {
      client.close();
    }
  }

  // Logout method: removes the stored user_id, logging out the current user.
  Future<void> logout() async {
    await _securePrefs.remove("user_id");
  }

  // isLoggedIn method: checks if a user_id is stored, meaning the user is logged in.
  Future<bool> isLoggedIn() async {
    try {
      // getString returns a Future<String> that is null if the key does not exist.
      String? userId = await _securePrefs.getString("user_id");
      return (userId != null && userId.isNotEmpty);
    } catch (e) {
      // In case of an error, return false.
      return false;
    }
  }
}
