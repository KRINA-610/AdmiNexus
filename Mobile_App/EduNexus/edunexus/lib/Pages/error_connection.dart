// File: lib/error_connection.dart
import 'package:edunexus/Pages/announcements_home.dart';
import 'package:flutter/material.dart';

class ErrorConnection extends StatelessWidget {
  final String message;

  const ErrorConnection({Key? key, required this.message}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text("Connection Error"),
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.error, color: Colors.red, size: 80),
              SizedBox(height: 20),
              Text(
                "Oops!",
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
              ),
              SizedBox(height: 10),
              Text(
                message,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 16, color: Colors.black54),
              ),
              SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {
                  // Optionally navigate back to the main page or retry
                  Navigator.pushReplacement(context, 
                  MaterialPageRoute(builder: (context)=>MyApp()));
                },
                child: Text("Retry"),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
